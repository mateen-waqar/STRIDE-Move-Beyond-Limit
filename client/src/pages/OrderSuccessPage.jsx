import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { fetchMyOrderByIdApi } from '../services/orderService.js';
import { formatPKR } from '../utils/formatters.js';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyOrderByIdApi(id)
      .then(setOrder)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load order confirmation.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center text-xs tracking-[0.2em] text-neutral-500 uppercase">
        Loading confirmation...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="text-sm font-semibold text-red-700">{error || 'Order not found.'}</p>
        <Link
          to="/orders"
          className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold text-white uppercase"
        >
          View My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div className="border border-neutral-200 bg-neutral-50 p-8 sm:p-10">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          <p className="mt-4 text-[11px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
            Order Confirmed
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
            Thank you for your order.
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Order <span className="font-mono font-semibold text-neutral-950">{order.orderNumber}</span>{' '}
            has been placed via Cash on Delivery (COD).
          </p>

          <dl className="mt-8 space-y-2 border-t border-neutral-200 pt-6 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Items</dt>
              <dd className="font-medium text-neutral-950">
                {order.items.reduce((sum, i) => sum + i.quantity, 0)} pair(s)
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Payment Method</dt>
              <dd className="font-medium text-neutral-950">{order.paymentMethod}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold text-neutral-950">
              <dt>Grand Total</dt>
              <dd>{formatPKR(order.total)}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={`/orders/${order._id}`}
              className="bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-neutral-800"
            >
              View Order Details
            </Link>
            <Link
              to="/shop"
              className="border border-neutral-300 bg-white px-6 py-3 text-xs font-semibold tracking-[0.16em] text-neutral-900 uppercase hover:border-neutral-950"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
