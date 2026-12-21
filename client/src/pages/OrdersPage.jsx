import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { fetchMyOrdersApi } from '../services/orderService.js';
import { formatPKR } from '../utils/formatters.js';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyOrdersApi()
      .then(setOrders)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load your orders.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
            Account History
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">My Orders</h1>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs tracking-[0.18em] text-neutral-500 uppercase">
            Loading orders...
          </div>
        ) : error ? (
          <div className="mt-8 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="my-12 border border-neutral-200 bg-neutral-50 px-6 py-20 text-center">
            <Package className="mx-auto h-8 w-8 text-neutral-400" />
            <h2 className="mt-4 text-base font-medium text-neutral-950">No orders placed yet</h2>
            <p className="mt-1 text-xs text-neutral-500">
              Your completed STRIDE purchases will appear here.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {orders.map((order) => (
              <Link
                key={order._id}
                to={`/orders/${order._id}`}
                className="flex flex-wrap items-center justify-between gap-4 border border-neutral-200 p-6 transition-colors hover:border-neutral-950"
              >
                <div>
                  <p className="font-mono text-sm font-semibold text-neutral-950">
                    {order.orderNumber}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {new Date(order.createdAt).toLocaleDateString('en-PK', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    &bull; {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) &bull;{' '}
                    {order.paymentMethod}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="bg-neutral-100 px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-neutral-800 uppercase">
                    {order.orderStatus}
                  </span>
                  <span className="text-sm font-semibold text-neutral-950">
                    {formatPKR(order.total)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
