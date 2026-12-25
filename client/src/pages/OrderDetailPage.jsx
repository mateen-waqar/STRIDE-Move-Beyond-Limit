import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cancelMyOrderApi, fetchMyOrderByIdApi } from '../services/orderService.js';
import { formatDate, formatPKR, formatShipping, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import OrderStatusTimeline from '../components/OrderStatusTimeline.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Notice from '../components/ui/Notice.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchMyOrderByIdApi(id)
      .then(setOrder)
      .catch((err) => setError(err.response?.data?.message || 'We could not load this order.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Cancel this order? The shoes go back on sale.')) return;
    setCancelling(true);
    setError('');
    try {
      const res = await cancelMyOrderApi(id, 'Cancelled by customer');
      setOrder(res.order);
    } catch (err) {
      setError(err.response?.data?.message || 'We could not cancel this order. Please try again.');
      // The seller may have moved the order on, so show where it is now
      await fetchMyOrderByIdApi(id)
        .then(setOrder)
        .catch(() => {});
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <p role="status" className="shell py-20">
        Loading your order…
      </p>
    );
  }

  if (!order) {
    return (
      <div className="shell py-12">
        <EmptyState
          title="We can't show this order"
          text={error || 'Order not found.'}
          to="/orders"
          action="See your orders"
        />
      </div>
    );
  }

  const address = order.shippingAddress || {};
  const canCancel = ['pending', 'confirmed'].includes(order.orderStatus);

  return (
    <div className="shell py-8 pb-14 lg:py-12 lg:pb-20">
      <Link to="/orders" className="link inline-flex min-h-11 items-center gap-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Your orders
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-6">
        <div className="min-w-0">
          <h1 className="display text-4xl break-words sm:text-6xl">{order.orderNumber}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-body">
            <StatusBadge status={order.orderStatus} />
            Placed {formatDate(order.createdAt, { time: true })}
          </p>
        </div>
        {canCancel && (
          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancelOrder}
            className="btn btn-danger"
          >
            {cancelling ? 'Cancelling…' : 'Cancel this order'}
          </button>
        )}
      </div>

      {error && <Notice className="mt-6">{error}</Notice>}

      <div className="mt-8">
        <OrderStatusTimeline
          currentStatus={order.orderStatus}
          statusHistory={order.statusHistory}
          cancellation={order.cancellation}
        />
      </div>

      <div className="mt-10 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,1fr)]">
        <ul>
          {order.items.map((item, index) => (
            <li
              key={`${item.product}-${index}`}
              className="flex gap-4 border-b border-line py-5 first:pt-0 sm:gap-6"
            >
              <img
                {...productImage(item.image, '8rem')}
                alt=""
                onError={handleImageFallback}
                className="h-24 w-24 shrink-0 rounded-chip bg-photo object-cover sm:h-32 sm:w-32"
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-x-4 gap-y-2 sm:flex-row">
                <div className="min-w-0">
                  <p className="text-lg font-semibold break-words">{item.name}</p>
                  <p className="text-body">
                    {item.size}, {item.color}
                  </p>
                  {item.quantity > 1 && (
                    <p className="text-body">
                      {item.quantity} pairs at {formatPKR(item.price)}
                    </p>
                  )}
                </div>
                <p className="figure text-[1.75rem] sm:text-3xl">{formatPKR(item.lineTotal)}</p>
              </div>
            </li>
          ))}
        </ul>

        <section className="rounded-chip bg-bone">
          <h2 className="border-b border-line px-6 py-4 text-xl font-bold">Order total</h2>
          <div className="p-6">
            <dl className="space-y-2.5">
              <div className="flex justify-between">
                <dt>Shoes</dt>
                <dd>{formatPKR(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{formatShipping(order.shippingFee)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Payment</dt>
                <dd>Cash on delivery</dd>
              </div>
            </dl>
            <p className="mt-5 flex items-end justify-between border-t border-line pt-5">
              <span className="text-lg font-semibold">Total</span>
              <span className="figure text-[2.75rem]">{formatPKR(order.total)}</span>
            </p>
            <h3 className="mt-6 border-t border-line pt-5 font-semibold">Delivering to</h3>
            <address className="mt-1.5 break-words text-body not-italic">
              {address.fullName}
              <br />
              {address.address}
              <br />
              {address.city}, {address.province} {address.postalCode}
              <br />
              {address.phone}
            </address>
          </div>
        </section>
      </div>
    </div>
  );
}
