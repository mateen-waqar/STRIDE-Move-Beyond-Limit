import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  // Returned: the customer refused the parcel or could not be reached, and it came back
  shipped: ['delivered', 'returned'],
  delivered: [],
  cancelled: [],
  returned: [],
};

/** Orders that brought in no money. Left out of revenue and customer spending. */
export const UNPAID_STATUSES = ['cancelled', 'returned'];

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
 * Closes an order as cancelled or returned, and restores size-wise product stock exactly once.
 * Pairs whose size or product no longer exists are listed in `cancellation.notRestocked`.
 * Uses MongoDB ACID transaction when supported, with an atomic conditional
 * guard (`stockRestored: false`) fallback on standalone instances.
 */
export async function cancelOrderAndRestoreStock({
  orderId,
  status = 'cancelled',
  cancelledBy,
  reason = '',
  allowedCurrentStatuses,
}) {
  const now = new Date();
  const cleanReason = String(reason || '').trim() || (status === 'returned' ? 'Refused or returned' : `Cancelled by ${cancelledBy}`);

  const statusFilter =
    Array.isArray(allowedCurrentStatuses) && allowedCurrentStatuses.length > 0
      ? { $in: allowedCurrentStatuses }
      : { $nin: ['delivered', ...UNPAID_STATUSES] };

  const applyCancel = async (session = null) => {
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,
        orderStatus: statusFilter,
        stockRestored: false,
      },
      {
        $set: {
          orderStatus: status,
          stockRestored: true,
          cancellation: {
            cancelledAt: now,
            cancelledBy,
            reason: cleanReason,
          },
        },
        $push: {
          statusHistory: {
            status,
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

    const notRestocked = [];
    for (const item of updatedOrder.items) {
      const { matchedCount } = await Product.updateOne(
        { _id: item.product, 'sizes.size': item.size },
        { $inc: { 'sizes.$.stock': item.quantity } },
        session ? { session } : {}
      );
      if (matchedCount === 0) {
        notRestocked.push({ name: item.name, size: item.size, quantity: item.quantity });
      }
    }
    if (notRestocked.length === 0) return updatedOrder;

    return Order.findOneAndUpdate(
      { _id: orderId },
      { $set: { 'cancellation.notRestocked': notRestocked } },
      { returnDocument: 'after', session }
    );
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
