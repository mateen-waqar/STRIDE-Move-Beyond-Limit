import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchMyOrderByIdApi } from '../services/orderService.js';
import { formatPKR } from '../utils/formatters.js';
import ShoeScene from '../components/ShoeScene.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyOrderByIdApi(id)
      .then(setOrder)
      .catch((err) => setError(err.response?.data?.message || 'We could not load this order.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <p role="status" className="shell py-20">
        Loading your order…
      </p>
    );
  }

  if (error || !order) {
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

  return (
    <section className="relative flex flex-col overflow-hidden bg-ink text-white hero-wide:min-h-[clamp(40rem,50vw,48rem)]">
      <ShoeScene
        kind="hero"
        only="boot"
        size={Number.parseInt(order.items[0].size.replace(/\D+/, ''), 10) || undefined}
        still="/stills/order-placed.webp"
        className="relative h-[clamp(20rem,70vw,36rem)] hero-wide:absolute hero-wide:inset-0 hero-wide:h-auto"
      />
      <div className="pointer-events-none relative px-[clamp(1rem,4vw,3.5rem)] pt-6 pb-12 hero-wide:pt-[clamp(1.75rem,4vw,3.75rem)] [&_a]:pointer-events-auto">
        <h1 className="display text-[min(15.6vw,6rem)] hero-wide:text-[clamp(3rem,7.4vw,7.5rem)]">
          Order placed
        </h1>
        <p className="mt-5 max-w-[36ch] text-xl leading-snug text-[#d9d5cf]">
          Keep {formatPKR(order.total)} in cash ready for delivery. Your order number is{' '}
          <strong className="font-semibold whitespace-nowrap text-white">
            {order.orderNumber}
          </strong>
          .
        </p>
        <div className="mt-8 flex flex-wrap gap-2.5">
          <Link to={`/orders/${order._id}`} className="btn btn-primary min-h-14 px-6 text-lg">
            Track this order
          </Link>
          <Link to="/shop" className="btn min-h-14 px-6 text-lg">
            Keep shopping
          </Link>
        </div>
      </div>
    </section>
  );
}
