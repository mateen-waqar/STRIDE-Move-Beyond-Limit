import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  Clock,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { fetchSellerDashboard } from '../services/sellerService.js';
import { formatPKR } from '../utils/formatters.js';

export default function SellerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSellerDashboard(5)
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load seller dashboard metrics.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  if (loading) {
    return (
      <div className="border border-neutral-200 bg-white p-12 text-center text-xs tracking-[0.18em] text-neutral-500 uppercase">
        Loading seller metrics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-200 bg-white p-8">
        <p className="text-sm font-semibold text-red-700">Failed to load dashboard</p>
        <p className="mt-1 text-xs text-red-600">{error}</p>
        <button
          type="button"
          onClick={retryLoad}
          className="mt-4 inline-flex items-center gap-2 bg-neutral-950 px-4 py-2 text-xs font-semibold text-white uppercase"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const m = data?.metrics || {};
  const lowStockProducts = data?.lowStockProducts || [];
  const recentOrders = data?.recentOrders || [];

  const cards = [
    {
      label: 'Total Orders',
      value: m.totalOrders ?? 0,
      sub: `${m.pendingOrders ?? 0} pending • ${m.cancelledOrders ?? 0} cancelled`,
      icon: ShoppingCart,
    },
    {
      label: 'Total Revenue',
      value: formatPKR(m.totalRevenue ?? 0),
      sub: 'Excludes cancelled orders',
      icon: TrendingUp,
    },
    {
      label: 'Active Products',
      value: m.activeProducts ?? 0,
      sub: `${m.totalProducts ?? 0} total • ${m.draftProducts ?? 0} draft`,
      icon: Boxes,
    },
    {
      label: 'Fulfillment Pipeline',
      value: `${m.processingOrders ?? 0} / ${m.shippedOrders ?? 0}`,
      sub: `${m.deliveredOrders ?? 0} delivered`,
      icon: Clock,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
            Store Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
            Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/seller/orders"
            className="border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-900 hover:border-neutral-950"
          >
            Manage Orders
          </Link>
          <Link
            to="/seller/products/new"
            className="bg-neutral-950 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-neutral-800"
          >
            Add Product
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="border border-neutral-200 bg-white p-6">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-xs font-medium tracking-[0.1em] uppercase">{card.label}</span>
                <Icon className="h-4 w-4" />
              </div>
              <p className="mt-3 text-2xl font-semibold text-neutral-950">{card.value}</p>
              <p className="mt-1 text-xs text-neutral-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Order Status Breakdown */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Pending', count: m.pendingOrders ?? 0 },
          { label: 'Processing', count: m.processingOrders ?? 0 },
          { label: 'Shipped', count: m.shippedOrders ?? 0 },
          { label: 'Delivered', count: m.deliveredOrders ?? 0 },
          { label: 'Cancelled', count: m.cancelledOrders ?? 0 },
        ].map((st) => (
          <div key={st.label} className="border border-neutral-200 bg-white px-4 py-3">
            <p className="text-[11px] font-medium text-neutral-500 uppercase">{st.label}</p>
            <p className="mt-1 text-lg font-semibold text-neutral-950">{st.count}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <section className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-neutral-700" />
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Recent Orders
              </h2>
            </div>
            <Link
              to="/seller/orders"
              className="text-xs text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
            >
              View All
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500">
              No customer orders placed yet.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {recentOrders.map((order) => (
                <div key={order._id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <Link
                      to={`/seller/orders/${order._id}`}
                      className="font-mono text-xs font-semibold text-neutral-950 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {order.shippingAddress?.fullName || order.user?.name} &bull;{' '}
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-neutral-950">
                      {formatPKR(order.total)}
                    </p>
                    <span className="mt-1 inline-block bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-700 uppercase">
                      {order.orderStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Low-Stock Products */}
        <section className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Low-Stock Alerts (&le; {m.lowStockThreshold ?? 5})
              </h2>
            </div>
            <Link
              to="/seller/inventory"
              className="text-xs text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
            >
              Manage Inventory
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500">
              No low-stock products detected.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {lowStockProducts.map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <Link
                      to={`/seller/products/${item._id}/edit`}
                      className="text-sm font-medium text-neutral-950 hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      SKU: {item.sku} &bull; {item.category}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-amber-700">
                      {item.lowSizes.map((s) => `${s.size} (${s.stock})`).join(', ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
