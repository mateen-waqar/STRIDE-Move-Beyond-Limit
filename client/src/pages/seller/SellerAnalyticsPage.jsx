import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt, RefreshCw, ShoppingCart, TrendingUp, XCircle } from 'lucide-react';
import RevenueChart from '../../components/seller/RevenueChart.jsx';
import { fetchSellerAnalytics } from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';

const RANGES = [
  { key: '7d', label: '7 Days', previous: 'previous 7 days' },
  { key: '30d', label: '30 Days', previous: 'previous 30 days' },
  { key: '12w', label: '12 Weeks', previous: 'previous 12 weeks' },
  { key: '12m', label: '12 Months', previous: 'previous 12 months' },
];

function formatPercent(ratio) {
  return `${(ratio * 100).toLocaleString('en-PK', { maximumFractionDigits: 1 })}%`;
}

function describeChange(current, previous, periodLabel) {
  if (!previous) return `No data for the ${periodLabel}`;
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return `Level with the ${periodLabel}`;
  return `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change).toLocaleString('en-PK')}% vs ${periodLabel}`;
}

export default function SellerAnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSellerAnalytics(range)
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, reloadKey]);

  const selectRange = (key) => {
    if (key === range) return;
    setLoading(true);
    setRange(key);
  };

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  const renderReport = () => {
    const { summary, previousSummary, statuses, series, unit, topProducts, categories } = data;
    // The numbers on screen belong to data.range until the next range finishes loading
    const previousLabel = RANGES.find((r) => r.key === data.range).previous;
    const hasPrevious = previousSummary.totalOrders > 0;
    const topCategorySales = Math.max(...categories.map((c) => c.sales), 1);

    const cards = [
      {
        label: 'Revenue',
        value: formatPKR(summary.revenue),
        sub: describeChange(summary.revenue, previousSummary.revenue, previousLabel),
        icon: TrendingUp,
      },
      {
        label: 'Orders',
        value: summary.totalOrders,
        sub: describeChange(summary.totalOrders, previousSummary.totalOrders, previousLabel),
        icon: ShoppingCart,
      },
      {
        label: 'Average Order',
        value: formatPKR(summary.averageOrderValue),
        sub: describeChange(
          summary.averageOrderValue,
          previousSummary.averageOrderValue,
          previousLabel
        ),
        icon: Receipt,
      },
      {
        label: 'Cancelled',
        value: formatPercent(summary.cancellationRate),
        sub: `${summary.cancelledOrders} of ${summary.totalOrders} orders${
          hasPrevious ? ` • was ${formatPercent(previousSummary.cancellationRate)}` : ''
        }`,
        icon: XCircle,
      },
    ];

    return (
      <div
        aria-busy={loading}
        className={`space-y-8 transition-opacity ${loading ? 'opacity-50' : ''}`}
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="border border-neutral-200 bg-white p-6">
                <div className="flex items-center justify-between text-neutral-500">
                  <span className="text-xs font-medium tracking-[0.1em] uppercase">
                    {card.label}
                  </span>
                  <Icon className="h-4 w-4" />
                </div>
                <p className="mt-3 text-2xl font-semibold text-neutral-950">{card.value}</p>
                <p className="mt-1 text-xs text-neutral-500">{card.sub}</p>
              </div>
            );
          })}
        </div>

        {summary.totalOrders === 0 ? (
          <div className="border border-neutral-200 bg-white px-6 py-12 text-center text-xs text-neutral-500">
            No orders were placed in this period.
          </div>
        ) : (
          <>
            <RevenueChart key={data.range} series={series} unit={unit} />

            <div className="grid items-start gap-6 lg:grid-cols-2">
              <section className="border border-neutral-200 bg-white">
                <div className="border-b border-neutral-200 px-6 py-4">
                  <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                    Top Products
                  </h2>
                </div>
                {topProducts.length === 0 ? (
                  <p className="px-6 py-12 text-center text-xs text-neutral-500">
                    Every order in this period was cancelled.
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-100">
                    {topProducts.map((product) => (
                      <div
                        key={product._id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div className="min-w-0">
                          {product.exists ? (
                            <Link
                              to={`/seller/products/${product._id}/edit`}
                              className="text-sm font-medium text-neutral-950 hover:underline"
                            >
                              {product.name}
                            </Link>
                          ) : (
                            <p className="text-sm font-medium text-neutral-950">{product.name}</p>
                          )}
                          <p className="mt-0.5 text-xs text-neutral-500">
                            {product.units} {product.units === 1 ? 'pair' : 'pairs'} sold
                          </p>
                        </div>
                        <p className="shrink-0 text-xs font-semibold text-neutral-950">
                          {formatPKR(product.sales)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="space-y-6">
                {categories.length > 0 && (
                  <section className="border border-neutral-200 bg-white">
                    <div className="border-b border-neutral-200 px-6 py-4">
                      <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                        Sales by Category
                      </h2>
                    </div>
                    <div className="space-y-5 px-6 py-5">
                      {categories.map((category) => (
                        <div key={category.name}>
                          <div className="flex items-baseline justify-between gap-4 text-xs">
                            <span className="font-medium text-neutral-950">
                              {category.name}{' '}
                              <span className="font-normal text-neutral-500">
                                &bull; {category.units} {category.units === 1 ? 'pair' : 'pairs'}
                              </span>
                            </span>
                            <span className="font-semibold text-neutral-950">
                              {formatPKR(category.sales)}
                            </span>
                          </div>
                          <div
                            className="mt-2 h-2 bg-neutral-950"
                            style={{ width: `${(category.sales / topCategorySales) * 100}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="border border-neutral-200 bg-white">
                  <div className="border-b border-neutral-200 px-6 py-4">
                    <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                      Orders by Status
                    </h2>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="sr-only">
                      <tr>
                        <th>Status</th>
                        <th>Orders</th>
                        <th>Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 tabular-nums">
                      {statuses.map((s) => (
                        <tr key={s.status}>
                          <td className="px-6 py-3 text-neutral-700 capitalize">{s.status}</td>
                          <td className="px-6 py-3 text-right text-neutral-700">{s.count}</td>
                          <td className="px-6 py-3 text-right font-semibold text-neutral-950">
                            {formatPKR(s.value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            </div>

            <p className="text-xs text-neutral-500">
              Revenue counts every order that was not cancelled, on the day it was placed, and
              includes shipping. Product and category sales leave shipping out.
            </p>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
            Store Performance
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
            Analytics
          </h1>
        </div>
        <div role="group" aria-label="Reporting period" className="flex">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={range === r.key}
              onClick={() => selectRange(r.key)}
              className={`-ml-px border px-3 py-2 text-xs font-medium first:ml-0 sm:px-4 ${
                range === r.key
                  ? 'border-neutral-950 bg-neutral-950 text-white'
                  : 'border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="border border-red-200 bg-white p-8">
          <p className="text-sm font-semibold text-red-700">Failed to load analytics</p>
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
      ) : data ? (
        renderReport()
      ) : (
        <div className="border border-neutral-200 bg-white p-12 text-center text-xs tracking-[0.18em] text-neutral-500 uppercase">
          Loading analytics...
        </div>
      )}
    </div>
  );
}
