import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Boxes, Package, RefreshCw, ShoppingCart, TrendingUp } from 'lucide-react';
import { fetchSellerDashboard } from '../services/sellerService.js';
import { formatPKR } from '../utils/formatters.js';

export default function SellerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchSellerDashboard(5);
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load seller dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
          onClick={loadDashboard}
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
  const recentProducts = data?.recentProducts || [];

  const cards = [
    {
      label: 'Total Products',
      value: m.totalProducts ?? 0,
      sub: `${m.draftProducts ?? 0} draft`,
      icon: Package,
    },
    {
      label: 'Active Products',
      value: m.activeProducts ?? 0,
      sub: 'Live on storefront',
      icon: Boxes,
    },
    {
      label: 'Total Orders',
      value: m.totalOrders ?? 0,
      sub: 'Orders launch in Phase 5',
      icon: ShoppingCart,
    },
    {
      label: 'Total Revenue',
      value: formatPKR(m.totalRevenue ?? 0),
      sub: 'Available after Phase 5',
      icon: TrendingUp,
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
            to="/seller/categories"
            className="border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-900 hover:border-neutral-950"
          >
            Manage Categories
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

      <div className="grid gap-6 lg:grid-cols-2">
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

        {/* Recent Products */}
        <section className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Recent Products
            </h2>
            <Link
              to="/seller/products"
              className="text-xs text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
            >
              View All
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500">
              No products created yet.{' '}
              <Link to="/seller/products/new" className="font-semibold text-neutral-950 underline">
                Add your first product
              </Link>
              .
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {recentProducts.map((product) => (
                <div key={product._id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.images?.[0]}
                      alt={product.name}
                      className="h-10 w-10 bg-neutral-100 object-cover"
                    />
                    <div>
                      <Link
                        to={`/seller/products/${product._id}/edit`}
                        className="text-sm font-medium text-neutral-950 hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-neutral-500">
                        {product.category?.name || 'Uncategorized'} &bull; {product.sku}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-neutral-950">
                      {formatPKR(product.price)}
                    </p>
                    <span
                      className={`mt-1 inline-block px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        product.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : product.status === 'draft'
                            ? 'bg-neutral-100 text-neutral-600'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {product.status}
                    </span>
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
