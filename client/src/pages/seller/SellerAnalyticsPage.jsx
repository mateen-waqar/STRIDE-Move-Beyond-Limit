import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Notice from '../../components/ui/Notice.jsx';
import RevenueChart from '../../components/seller/RevenueChart.jsx';
import { fetchSellerAnalytics } from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';

const RANGES = [
  { key: '7d', label: '7 days', previous: 'previous 7 days' },
  { key: '30d', label: '30 days', previous: 'previous 30 days' },
  { key: '12w', label: '12 weeks', previous: 'previous 12 weeks' },
  { key: '12m', label: '12 months', previous: 'previous 12 months' },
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
      },
      {
        label: 'Orders',
        value: summary.totalOrders,
        sub: describeChange(summary.totalOrders, previousSummary.totalOrders, previousLabel),
      },
      {
        label: 'Average order',
        value: formatPKR(summary.averageOrderValue),
        sub: describeChange(
          summary.averageOrderValue,
          previousSummary.averageOrderValue,
          previousLabel
        ),
      },
      {
        label: 'Cancelled',
        value: formatPercent(summary.cancellationRate),
        sub: `${summary.cancelledOrders} of ${summary.totalOrders} orders${
          hasPrevious ? `, was ${formatPercent(previousSummary.cancellationRate)}` : ''
        }`,
      },
    ];
    // All figures share one size, small enough for the longest to fit its card
    const longestValue = Math.max(...cards.map((card) => String(card.value).length));

    return (
      <div
        aria-busy={loading}
        className={`space-y-8 transition-opacity ${loading ? 'opacity-50' : ''}`}
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="panel @container p-6">
              <p className="font-semibold">{card.label}</p>
              <p
                className="figure mt-2.5 whitespace-nowrap"
                style={{ fontSize: `min(2.75rem, ${220 / longestValue}cqi)` }}
              >
                {card.value}
              </p>
              <p className="mt-2 text-body">{card.sub}</p>
            </div>
          ))}
        </div>

        {summary.totalOrders === 0 ? (
          <div className="panel px-6 py-12 text-center text-[15px] text-body">
            No orders were placed in this period.
          </div>
        ) : (
          <>
            <RevenueChart key={data.range} series={series} unit={unit} />

            <div className="grid items-start gap-6 lg:grid-cols-2">
              <section className="panel">
                <div className="border-b border-line px-6 py-4">
                  <h2 className="panel-title">Best sellers</h2>
                </div>
                {topProducts.length === 0 ? (
                  <p className="px-6 py-12 text-center text-[15px] text-body">
                    Every order in this period was cancelled or returned.
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {topProducts.map((product) => (
                      <div
                        key={product._id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div className="min-w-0">
                          {product.exists ? (
                            <Link
                              to={`/seller/products/${product._id}/edit`}
                              className="text-base font-medium text-ink hover:underline"
                            >
                              {product.name}
                            </Link>
                          ) : (
                            <p className="text-base font-medium text-ink">{product.name}</p>
                          )}
                          <p className="mt-0.5 text-[15px] text-body">
                            {product.units} {product.units === 1 ? 'pair' : 'pairs'} sold
                          </p>
                        </div>
                        <p className="shrink-0 text-[15px] font-semibold text-ink">
                          {formatPKR(product.sales)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="space-y-6">
                {categories.length > 0 && (
                  <section className="panel">
                    <div className="border-b border-line px-6 py-4">
                      <h2 className="panel-title">Sales by type</h2>
                    </div>
                    <div className="space-y-5 px-6 py-5">
                      {categories.map((category) => (
                        <div key={category.name}>
                          <div className="flex items-baseline justify-between gap-4 text-[15px]">
                            <span className="font-medium text-ink">
                              {category.name}{' '}
                              <span className="font-normal text-body">
                                ({category.units} {category.units === 1 ? 'pair' : 'pairs'})
                              </span>
                            </span>
                            <span className="font-semibold text-ink">
                              {formatPKR(category.sales)}
                            </span>
                          </div>
                          <div
                            className="mt-2 h-2 bg-ink"
                            style={{ width: `${(category.sales / topCategorySales) * 100}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="panel">
                  <div className="border-b border-line px-6 py-4">
                    <h2 className="panel-title">Orders by stage</h2>
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Stage</th>
                        <th className="text-right">Orders</th>
                        <th className="text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {statuses.map((s) => (
                        <tr key={s.status}>
                          <td className="text-body capitalize">{s.status}</td>
                          <td className="text-right text-body">{s.count}</td>
                          <td className="text-right font-semibold text-ink">
                            {formatPKR(s.value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            </div>

            <p className="text-[15px] text-body">
              Revenue counts every order that was not cancelled or returned, on the day it was placed, and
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
          <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Analytics</h1>
        </div>
        <div role="group" aria-label="Reporting period" className="flex">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={range === r.key}
              onClick={() => selectRange(r.key)}
              className="option -ml-px first:ml-0"
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <Notice onRetry={retryLoad}>{error}</Notice>
      ) : data ? (
        renderReport()
      ) : (
        <div className="panel p-12 text-center text-[15px] text-body">Loading analytics…</div>
      )}
    </div>
  );
}
