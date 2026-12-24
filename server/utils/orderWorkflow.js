import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const CUSTOMER_CANCELLABLE_STATUSES = ['pending', 'confirmed'];

export function canTransitionStatus(currentStatus, nextStatus) {
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

export function isTransactionUnsupportedError(error) {
  const msg = error?.message || '';
  return (
    error?.code === 20 ||
    msg.includes('Transaction numbers are only allowed on a replica set') ||
    msg.includes('transactions are not supported') ||
    // How the driver reports it when the transaction's first operation is a write
    msg.includes('does not support retryable writes')
  );
}

/**
 * Cancels an order and restores size-wise product stock exactly once.
 * Uses MongoDB ACID transaction when supported, with an atomic conditional
 * guard (`stockRestored: false`) fallback on standalone instances.
 */
export async function cancelOrderAndRestoreStock({
  orderId,
  cancelledBy,
  reason = '',
  allowedCurrentStatuses,
}) {
  const now = new Date();
  const cleanReason = String(reason || '').trim() || `Cancelled by ${cancelledBy}`;

  const statusFilter =
    Array.isArray(allowedCurrentStatuses) && allowedCurrentStatuses.length > 0
      ? { $in: allowedCurrentStatuses }
      : { $nin: ['delivered', 'cancelled'] };

  const applyCancel = async (session = null) => {
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,
        orderStatus: statusFilter,
        stockRestored: false,
      },
      {
        $set: {
          orderStatus: 'cancelled',
          stockRestored: true,
          cancellation: {
            cancelledAt: now,
            cancelledBy,
            reason: cleanReason,
          },
        },
        $push: {
          statusHistory: {
            status: 'cancelled',
            changedAt: now,
            note: cleanReason,
          },
        },
      },
      { returnDocument: 'after', session }
    );

    if (!updatedOrder) {
      return null;
    }

    for (const item of updatedOrder.items) {
      await Product.updateOne(
        { _id: item.product, 'sizes.size': item.size },
        { $inc: { 'sizes.$.stock': item.quantity } },
        session ? { session } : {}
      );
    }

    return updatedOrder;
  };

  const session = await mongoose.startSession();
  try {
    let result = null;
    await session.withTransaction(async () => {
      result = await applyCancel(session);
    });
    return result;
  } catch (txError) {
    if (!isTransactionUnsupportedError(txError)) {
      throw txError;
    }
    return applyCancel(null);
  } finally {
    await session.endSession();
  }
}
