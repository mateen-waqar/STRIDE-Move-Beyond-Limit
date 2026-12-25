import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Notice from '../components/ui/Notice.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import { fetchSellerDashboard } from '../services/sellerService.js';
import { formatPKR, pluralize } from '../utils/formatters.js';

const STAGES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

function describeWaiting(count) {
  if (count === 0) return 'No orders waiting';
  return count === 1 ? '1 order needs you' : `${count} orders need you`;
}

function Total({ label, value, note }) {
  return (
    <div>
      <p className="font-semibold">{label}</p>
      <p className="figure mt-2.5 text-[clamp(2.5rem,4vw,3.75rem)] whitespace-nowrap">{value}</p>
      <p className="mt-2 text-body">{note}</p>
    </div>
  );
}

function LatestOrders({ orders }) {
  return (
    <section className="panel min-w-0 py-6">
      <div className="flex items-baseline justify-between gap-4 px-6 pb-3">
        <h2 className="panel-title">Latest orders</h2>
        <Link to="/seller/orders" className="link">
          See all
        </Link>
      </div>
      {orders.length === 0 ? (
        <p className="px-6 py-6 text-body">New orders show up here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table min-w-[36rem]">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="whitespace-nowrap">
                    <Link
                      to={`/seller/orders/${order._id}`}
                      className="font-semibold hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td>{order.shippingAddress?.fullName || order.user?.name}</td>
                  <td className="font-semibold whitespace-nowrap">{formatPKR(order.total)}</td>
                  <td>
                    <StatusBadge status={order.orderStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function RunningLow({ products, threshold }) {
  return (
    <section className="panel p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="panel-title">Running low</h2>
        <Link to="/seller/inventory" className="link">
          Update stock
        </Link>
      </div>
      <p className="mt-1 text-body">Sizes with {pluralize(threshold, 'pair')} or fewer</p>
      {products.length === 0 ? (
        <p className="mt-5 text-body">Every size has enough stock.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {products.map((product) => (
            <li key={product._id} className="py-3.5 last:pb-0">
              <Link
                to={`/seller/products/${product._id}/edit`}
                className="font-semibold break-words hover:underline"
              >
                {product.name}
              </Link>
              <p className="text-oxblood">
                {product.lowSizes.map((s) => `${s.size}: ${s.stock || 'none'}`).join(', ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function SellerDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSellerDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'We could not load your overview.');
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setError('');
    setReloadKey((k) => k + 1);
  };

  if (error) return <Notice onRetry={retryLoad}>{error}</Notice>;
  if (!data) return <p role="status">Loading your overview…</p>;

  const { metrics, lowStockProducts, recentOrders } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-[2.75rem] sm:text-[3.25rem]">
          {describeWaiting(metrics.pendingOrders)}
        </h1>
        <Link to="/seller/products/new" className="btn btn-primary min-h-14">
          Add a product
        </Link>
      </div>

      <section
        aria-label="Orders by stage"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-chip border border-line bg-line sm:grid-cols-5"
      >
        {STAGES.map((stage) => {
          const count = metrics[`${stage}Orders`];
          const needsAction = stage === 'pending' && count > 0;
          return (
            <Link
              key={stage}
              to={`/seller/orders?status=${stage}`}
              className={`px-5 py-4 first:col-span-2 sm:first:col-span-1 ${
                needsAction
                  ? 'bg-oxblood text-white hover:bg-oxblood-light'
                  : 'bg-white hover:bg-photo'
              }`}
            >
              <span className="figure block text-[2.5rem]">{count}</span>
              <span className="mt-1.5 block font-semibold capitalize">{stage}</span>
            </Link>
          );
        })}
      </section>

      <section aria-label="Totals" className="panel grid gap-6 p-6 sm:grid-cols-3">
        <Total
          label="Revenue"
          value={formatPKR(metrics.totalRevenue)}
          note="Leaves out cancelled and returned orders"
        />
        <Total
          label="Orders"
          value={metrics.totalOrders}
          note={metrics.cancelledOrders ? `${metrics.cancelledOrders} cancelled` : 'None cancelled'}
        />
        <Total
          label="Styles on sale"
          value={metrics.activeProducts}
          note={metrics.draftProducts ? pluralize(metrics.draftProducts, 'draft') : 'No drafts'}
        />
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.9fr)_minmax(18rem,1fr)]">
        <LatestOrders orders={recentOrders} />
        <RunningLow products={lowStockProducts} threshold={metrics.lowStockThreshold} />
      </div>
    </div>
  );
}
