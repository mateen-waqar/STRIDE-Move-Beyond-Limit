import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cancelMyOrderApi, fetchMyOrderByIdApi } from '../services/orderService.js';
import { formatPKR } from '../utils/formatters.js';
import OrderStatusTimeline from '../components/OrderStatusTimeline.jsx';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchMyOrderByIdApi(id)
      .then(setOrder)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load order details.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Cancel this order? Reserved footwear stock will be released.')) return;
    setCancelling(true);
    setError('');
    try {
      const res = await cancelMyOrderApi(id, 'Cancelled by customer');
      setOrder(res.order);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs tracking-[0.2em] text-neutral-500 uppercase">
        Loading order...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="text-sm font-semibold text-red-700">{error || 'Order not found.'}</p>
        <Link
          to="/orders"
          className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold text-white uppercase"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddress || {};
  const canCancel = ['pending', 'confirmed'].includes(order.orderStatus);

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Orders
          </Link>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
                Order Detail
              </p>
              <h1 className="mt-1 font-mono text-2xl font-semibold text-neutral-950 sm:text-3xl">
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

            <div className="flex items-center gap-3">
              {canCancel && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelOrder}
                  className="border border-red-300 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-red-700 uppercase hover:bg-red-50 disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Order'}
                </button>
              )}
              <span className="bg-neutral-950 px-3.5 py-2 text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
                {order.orderStatus}
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <OrderStatusTimeline
          currentStatus={order.orderStatus}
          statusHistory={order.statusHistory}
          cancellation={order.cancellation}
        />

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="divide-y divide-neutral-200 lg:col-span-8">
            {order.items.map((item, idx) => (
              <div key={`${item.product}-${idx}`} className="flex gap-4 py-5 first:pt-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-24 w-20 bg-neutral-100 object-cover"
                />
                <div className="flex flex-1 justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-neutral-950">{item.name}</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {item.color} &bull; {item.size} &bull; Qty {item.quantity}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Unit: {formatPKR(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-neutral-950">
                    {formatPKR(item.lineTotal)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6 lg:col-span-4">
            <div className="border border-neutral-200 bg-neutral-50 p-6">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Shipping Information
              </h2>
              <div className="mt-4 space-y-1 text-xs leading-relaxed text-neutral-700">
                <p className="font-semibold text-neutral-950">{addr.fullName}</p>
                <p>{addr.phone}</p>
                <p>{addr.email}</p>
                <p>{addr.address}</p>
                <p>
                  {addr.city}, {addr.province} {addr.postalCode}
                </p>
              </div>
            </div>

            <div className="border border-neutral-200 bg-neutral-50 p-6">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Payment &amp; Totals
              </h2>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-neutral-600">
                  <dt>Payment Method</dt>
                  <dd className="font-medium text-neutral-950">{order.paymentMethod}</dd>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <dt>Payment Status</dt>
                  <dd className="font-medium text-neutral-950 uppercase">{order.paymentStatus}</dd>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-neutral-950">{formatPKR(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <dt>Shipping</dt>
                  <dd className="font-medium text-neutral-950">
                    {order.shippingFee === 0 ? 'Complimentary' : formatPKR(order.shippingFee)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-sm font-semibold text-neutral-950">
                  <dt>Total</dt>
                  <dd>{formatPKR(order.total)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
