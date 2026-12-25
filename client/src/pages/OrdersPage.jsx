import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMyOrdersApi } from '../services/orderService.js';
import { formatDate, formatPKR, handleImageFallback, pluralize } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import Notice from '../components/ui/Notice.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';

function OrderRow({ order }) {
  const pairs = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <li className="border-b border-line">
      <Link
        to={`/orders/${order._id}`}
        className="group grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 py-5 sm:grid-cols-[auto_1fr_auto_auto] sm:gap-x-8"
      >
        <img
          {...productImage(order.items[0]?.image, '6rem')}
          alt=""
          onError={handleImageFallback}
          className="row-span-2 h-24 w-24 rounded-chip bg-photo object-cover sm:row-span-1"
        />
        <div className="min-w-0">
          <p className="text-lg font-semibold break-words group-hover:underline">
            {order.orderNumber}
          </p>
          <p className="text-body">
            {formatDate(order.createdAt)}, {pluralize(pairs, 'pair')}
          </p>
        </div>
        <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-2 sm:contents">
          <StatusBadge status={order.orderStatus} />
          <p className="figure text-[1.75rem] sm:min-w-36 sm:text-right sm:text-3xl">
            {formatPKR(order.total)}
          </p>
        </div>
      </Link>
    </li>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyOrdersApi()
      .then(setOrders)
      .catch((err) => setError(err.response?.data?.message || 'We could not load your orders.'))
      .finally(() => setLoading(false));
  }, []);

  const renderOrders = () => {
    if (loading) return <p role="status">Loading your orders…</p>;
    if (error) return <Notice>{error}</Notice>;
    if (orders.length === 0) {
      return (
        <EmptyState
          title="No orders yet"
          text="Your orders show up here as soon as you place one."
          to="/shop"
          action="See all shoes"
        />
      );
    }
    return (
      <ul>
        {orders.map((order) => (
          <OrderRow key={order._id} order={order} />
        ))}
      </ul>
    );
  };

  return (
    <div className="shell py-8 pb-14 lg:py-12 lg:pb-20">
      <PageHeader title="Your orders" />
      <div className="mt-6">{renderOrders()}</div>
    </div>
  );
}
