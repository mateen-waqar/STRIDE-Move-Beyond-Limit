import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchSellerOrderById, updateSellerOrderStatus } from '../../services/sellerService.js';
import { formatDate, formatPKR, formatShipping, pluralize } from '../../utils/formatters.js';
import OrderStatusTimeline from '../../components/OrderStatusTimeline.jsx';
import Notice from '../../components/ui/Notice.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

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

  const showOrder = (res) => {
    const transitions = res.allowedTransitions || [];
    setOrder(res.order);
    setAllowedTransitions(transitions);
    setNextStatus(transitions[0] || '');
  };
  const loadOrder = () => fetchSellerOrderById(id).then(showOrder);

  useEffect(() => {
    let active = true;
    fetchSellerOrderById(id)
      .then((res) => {
        if (active) showOrder(res);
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
      showOrder(res);
      setReason('');
      setSuccess(res.message || 'Order updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
      await loadOrder().catch(() => {});
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="panel p-12 text-center text-[15px] text-body">Loading order details…</div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <Notice>{error || 'Order not found.'}</Notice>
        <Link to="/seller/orders" className="link">
          All orders
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddress || {};

  return (
    <div className="space-y-6">
      <div>
        <Link to="/seller/orders" className="link inline-flex min-h-11 items-center gap-2">
          <ArrowLeft className="h-3.5 w-3.5" />
          All orders
        </Link>
        <h1 className="display mt-3 text-4xl break-words sm:text-[3.25rem]">{order.orderNumber}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-3 text-body">
          <StatusBadge status={order.orderStatus} />
          Placed {formatDate(order.createdAt, { time: true })}
        </p>
      </div>

      {error && <Notice>{error}</Notice>}
      {success && <Notice tone="success">{success}</Notice>}

      <OrderStatusTimeline
        currentStatus={order.orderStatus}
        statusHistory={order.statusHistory}
        cancellation={order.cancellation}
      />

      {order.cancellation?.notRestocked?.length > 0 && (
        <Notice>
          These pairs did not go back into stock, because the size or product was removed:{' '}
          {order.cancellation.notRestocked
            .map((item) => `${item.name}, ${item.size}, ${pluralize(item.quantity, 'pair')}`)
            .join('; ')}
          . To sell them again, add them to the product.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="panel p-6 lg:col-span-2">
          <h2 className="panel-title">Shoes to send</h2>
          <div className="mt-5 divide-y divide-line">
            {order.items.map((item, idx) => (
              <div key={`${item.product}-${idx}`} className="flex gap-4 py-4 first:pt-0">
                <img src={item.image} alt={item.name} className="h-20 w-16 bg-photo object-cover" />
                <div className="flex flex-1 justify-between gap-4">
                  <div>
                    <p className="text-base font-medium text-ink">{item.name}</p>
                    <p className="mt-1 text-[15px] text-body">
                      {item.size}, {item.color}, {pluralize(item.quantity, 'pair')}
                    </p>
                    <p className="mt-1 text-[15px] text-body">{formatPKR(item.price)} each</p>
                  </div>
                  <p className="text-base font-semibold text-ink">{formatPKR(item.lineTotal)}</p>
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-6 space-y-2 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between text-body">
              <dt>Shoes</dt>
              <dd className="font-medium text-ink">{formatPKR(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-body">
              <dt>Delivery</dt>
              <dd className="font-medium text-ink">{formatShipping(order.shippingFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold text-ink">
              <dt>Total</dt>
              <dd>{formatPKR(order.total)}</dd>
            </div>
          </dl>
        </div>

        {/* Right Column: Workflow + Customer + Payment */}
        <div className="space-y-6">
          <form onSubmit={handleStatusUpdate} className="panel p-6">
            <h2 className="panel-title">Move this order on</h2>

            {allowedTransitions.length === 0 ? (
              <p className="mt-3 text-[15px] text-body">
                This order is {order.orderStatus}. There is nothing left to do.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <select
                  value={nextStatus}
                  aria-label="New stage"
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="field capitalize"
                >
                  {allowedTransitions.map((st) => (
                    <option key={st} value={st}>
                      {st === 'returned' ? 'Returned (customer refused)' : st}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={reason}
                  aria-label="Note"
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    ['cancelled', 'returned'].includes(nextStatus)
                      ? 'Reason (optional)'
                      : 'Note for the customer (optional)'
                  }
                  className="field"
                />

                <button type="submit" disabled={updating} className="btn btn-primary w-full">
                  {updating ? 'Updating…' : 'Update order'}
                </button>
              </div>
            )}
          </form>

          <div className="panel p-6 text-[15px]">
            <h2 className="panel-title">Deliver to</h2>
            <div className="mt-4 space-y-1.5 text-body">
              <p className="font-semibold text-ink">{addr.fullName}</p>
              <p>{addr.email}</p>
              <p>{addr.phone}</p>
              <p className="pt-2">{addr.address}</p>
              <p>
                {addr.city}, {addr.province} {addr.postalCode}
              </p>
            </div>
          </div>

          <div className="panel p-6 text-[15px]">
            <h2 className="panel-title">Payment</h2>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between">
                <dt className="text-body">Method</dt>
                <dd className="font-medium text-ink">
                  {order.paymentMethod === 'COD' ? 'Cash on delivery' : order.paymentMethod}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-body">Status</dt>
                <dd className="font-medium text-ink capitalize">{order.paymentStatus}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
