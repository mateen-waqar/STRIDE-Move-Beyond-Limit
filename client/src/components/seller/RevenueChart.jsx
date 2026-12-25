import { useState } from 'react';
import { formatPKR } from '../../utils/formatters.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const compactNumber = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function formatDate(ms, options) {
  return new Date(ms).toLocaleDateString('en-PK', { ...options, timeZone: 'UTC' });
}

function axisLabel(date, unit) {
  const ms = Date.parse(date);
  return unit === 'month'
    ? formatDate(ms, { month: 'short' })
    : formatDate(ms, { month: 'short', day: 'numeric' });
}

function fullLabel(date, unit) {
  const ms = Date.parse(date);
  if (unit === 'month') return formatDate(ms, { month: 'long', year: 'numeric' });
  const day = { month: 'short', day: 'numeric' };
  if (unit === 'week') return `${formatDate(ms, day)} – ${formatDate(ms + 6 * DAY_MS, day)}`;
  return formatDate(ms, { weekday: 'short', ...day });
}

/** Rounds the axis up to a clean step so every gridline is a readable number. */
function getAxis(maxValue) {
  const rawStep = Math.max(maxValue, 1000) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep);
  const ticks = [0, step, step * 2, step * 3, step * 4];
  return { max: step * 4, ticks };
}

export default function RevenueChart({ series, unit }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [view, setView] = useState('chart');

  const { max, ticks } = getAxis(Math.max(...series.map((p) => p.revenue)));
  const labelStep = Math.ceil(series.length / 6);
  const active = activeIndex === null ? null : series[activeIndex];

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') setActiveIndex(null);
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : -1;
    setActiveIndex((i) => Math.min(series.length - 1, Math.max(0, (i ?? 0) + step)));
  };

  return (
    <section className="border border-neutral-200 bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-6 py-4">
        <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
          Revenue by {unit}
        </h2>
        <button
          type="button"
          onClick={() => {
            setActiveIndex(null);
            setView((v) => (v === 'chart' ? 'table' : 'chart'));
          }}
          className="text-xs text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
        >
          {view === 'chart' ? 'View as Table' : 'View as Chart'}
        </button>
      </div>

      {view === 'table' ? (
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
              <tr>
                <th className="px-6 py-3">Period</th>
                <th className="px-6 py-3 text-right">Orders</th>
                <th className="px-6 py-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 tabular-nums">
              {series.map((point) => (
                <tr key={point.date}>
                  <td className="px-6 py-3 text-neutral-700">{fullLabel(point.date, unit)}</td>
                  <td className="px-6 py-3 text-right text-neutral-700">{point.orders}</td>
                  <td className="px-6 py-3 text-right font-semibold text-neutral-950">
                    {formatPKR(point.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-6 pt-8 pb-5">
          <div className="flex gap-3">
            <div className="relative h-56 w-10 shrink-0 text-right text-[11px] text-neutral-500 tabular-nums">
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className="absolute right-0 translate-y-1/2"
                  style={{ bottom: `${(tick / max) * 100}%` }}
                >
                  {compactNumber.format(tick)}
                </span>
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <div
                role="group"
                tabIndex={0}
                aria-label={`Revenue by ${unit} in PKR. Use the left and right arrow keys to read each ${unit}.`}
                onKeyDown={handleKeyDown}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) {
                    setActiveIndex((i) => i ?? series.length - 1);
                  }
                }}
                onBlur={() => setActiveIndex(null)}
                onPointerLeave={() => setActiveIndex(null)}
                className="relative h-56 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950"
              >
                {ticks.map((tick) => (
                  <div
                    key={tick}
                    className={`absolute inset-x-0 h-px ${tick === 0 ? 'bg-neutral-300' : 'bg-neutral-100'}`}
                    style={{ bottom: `${(tick / max) * 100}%` }}
                  />
                ))}

                <div className="absolute inset-0 flex">
                  {series.map((point, index) => (
                    <div
                      key={point.date}
                      onPointerEnter={() => setActiveIndex(index)}
                      onPointerDown={() => setActiveIndex(index)}
                      className="flex h-full min-w-0 flex-1 items-end justify-center px-px"
                    >
                      <div
                        className={`w-full max-w-6 transition-colors ${
                          activeIndex === index ? 'bg-neutral-500' : 'bg-neutral-950'
                        }`}
                        style={{ height: `${(point.revenue / max) * 100}%` }}
                      />
                    </div>
                  ))}
                </div>

                <div aria-live="polite">
                  {active && (
                    <div
                      className="pointer-events-none absolute -top-6 z-10 border border-neutral-200 bg-white px-3 py-2 text-xs whitespace-nowrap shadow-sm"
                      style={
                        activeIndex < series.length / 2
                          ? { left: `${((activeIndex + 1) / series.length) * 100}%` }
                          : { right: `${((series.length - activeIndex) / series.length) * 100}%` }
                      }
                    >
                      <p className="font-semibold text-neutral-950">{formatPKR(active.revenue)}</p>
                      <p className="mt-0.5 text-neutral-500">
                        {active.orders} {active.orders === 1 ? 'order' : 'orders'} &bull;{' '}
                        {fullLabel(active.date, unit)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-2 flex h-4 text-[11px] text-neutral-500">
                {series.map((point, index) => (
                  <div key={point.date} className="flex min-w-0 flex-1 justify-center">
                    {index % labelStep === 0 && (
                      <span className="whitespace-nowrap">{axisLabel(point.date, unit)}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
