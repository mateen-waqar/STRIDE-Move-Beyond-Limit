import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  fetchSellerOrderById,
  updateSellerOrderStatus,
} from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';
import OrderStatusTimeline from '../../components/OrderStatusTimeline.jsx';

export default function SellerOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [allowedTransitions, setAllowedTransitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [reason, setReason] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    fetchSellerOrderById(id)
      .then((res) => {
        if (!active) return;
        setOrder(res.order);
        const transitions = res.allowedTransitions || [];
        setAllowedTransitions(transitions);
        setNextStatus(transitions[0] || '');
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    setError('');
    setSuccess('');
    setUpdating(true);
    try {
      const res = await updateSellerOrderStatus(id, nextStatus, reason);
      setOrder(res.order);
      const transitions = res.allowedTransitions || [];
      setAllowedTransitions(transitions);
      setNextStatus(transitions[0] || '');
      setReason('');
      setSuccess(res.message || 'Order status updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="border border-neutral-200 bg-white p-12 text-center text-xs text-neutral-500 uppercase">
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="border border-red-200 bg-white p-8">
        <p className="text-sm font-semibold text-red-700">{error || 'Order not found.'}</p>
        <Link to="/seller/orders" className="mt-4 inline-block text-xs underline">
          Back to Orders
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddress || {};

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/seller/orders"
          className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Orders
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-mono text-2xl font-semibold text-neutral-950">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              Placed on{' '}
              {new Date(order.createdAt).toLocaleString('en-PK', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <span className="bg-neutral-950 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
            {order.orderStatus}
          </span>
        </div>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {success}
        </div>
      )}

      <OrderStatusTimeline
        currentStatus={order.orderStatus}
        statusHistory={order.statusHistory}
        cancellation={order.cancellation}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="border border-neutral-200 bg-white p-6 lg:col-span-2">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
            Ordered Products
          </h2>
          <div className="mt-5 divide-y divide-neutral-100">
            {order.items.map((item, idx) => (
              <div key={`${item.product}-${idx}`} className="flex gap-4 py-4 first:pt-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-20 w-16 bg-neutral-100 object-cover"
                />
                <div className="flex flex-1 justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-neutral-950">{item.name}</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {item.color} &bull; {item.size} &bull; Qty {item.quantity}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Snapshot Price: {formatPKR(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-neutral-950">
                    {formatPKR(item.lineTotal)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-6 space-y-2 border-t border-neutral-200 pt-4 text-xs">
            <div className="flex justify-between text-neutral-600">
              <dt>Subtotal</dt>
              <dd className="font-medium text-neutral-950">{formatPKR(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-neutral-600">
              <dt>Shipping Fee</dt>
              <dd className="font-medium text-neutral-950">
                {order.shippingFee === 0 ? 'Complimentary' : formatPKR(order.shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-semibold text-neutral-950">
              <dt>Grand Total</dt>
              <dd>{formatPKR(order.total)}</dd>
            </div>
          </dl>
        </div>

        {/* Right Column: Workflow + Customer + Payment */}
        <div className="space-y-6">
          <form onSubmit={handleStatusUpdate} className="border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Update Status
            </h2>

            {allowedTransitions.length === 0 ? (
              <p className="mt-3 text-xs text-neutral-500">
                No further status transitions are available for a{' '}
                <span className="font-semibold uppercase">{order.orderStatus}</span> order.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 text-xs font-medium capitalize focus:border-neutral-950 focus:outline-none"
                >
                  {allowedTransitions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    nextStatus === 'cancelled'
                      ? 'Cancellation reason (optional)'
                      : 'Status note (optional)'
                  }
                  className="w-full border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={updating}
                  className="w-full bg-neutral-950 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Apply Status'}
                </button>
              </div>
            )}
          </form>

          <div className="border border-neutral-200 bg-white p-6 text-xs">
            <h2 className="font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Customer &amp; Shipping
            </h2>
            <div className="mt-4 space-y-1.5 text-neutral-700">
              <p className="font-semibold text-neutral-950">{addr.fullName}</p>
              <p>{addr.email}</p>
              <p>{addr.phone}</p>
              <p className="pt-2">{addr.address}</p>
              <p>
                {addr.city}, {addr.province} {addr.postalCode}
              </p>
            </div>
          </div>

          <div className="border border-neutral-200 bg-white p-6 text-xs">
            <h2 className="font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Payment
            </h2>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Method</dt>
                <dd className="font-medium text-neutral-950">{order.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Payment Status</dt>
                <dd className="font-medium text-neutral-950 uppercase">{order.paymentStatus}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
