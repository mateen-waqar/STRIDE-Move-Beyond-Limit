import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchMyOrderByIdApi } from '../services/orderService.js';
import { formatPKR } from '../utils/formatters.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyOrderByIdApi(id)
      .then(setOrder)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load order details.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center text-xs tracking-[0.2em] text-neutral-500 uppercase">
        Loading order...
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
          Back to Orders
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddress || {};

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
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
          <span className="bg-neutral-950 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
            {order.orderStatus}
          </span>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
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
