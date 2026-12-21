import { CheckCircle2, Circle, XCircle } from 'lucide-react';

const STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export default function OrderStatusTimeline({ currentStatus, statusHistory = [], cancellation }) {
  const isCancelled = currentStatus === 'cancelled';
  const currentIdx = STEPS.findIndex((s) => s.key === currentStatus);

  return (
    <div className="border border-neutral-200 bg-white p-6">
      <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
        Order Timeline
      </h2>

      {isCancelled ? (
        <div className="mt-5 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold uppercase">Order Cancelled</p>
            {cancellation?.reason && <p className="mt-1">Reason: {cancellation.reason}</p>}
            {cancellation?.cancelledAt && (
              <p className="mt-1 text-[11px] text-red-700">
                Cancelled on{' '}
                {new Date(cancellation.cancelledAt).toLocaleString('en-PK', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                {cancellation.cancelledBy ? `(${cancellation.cancelledBy})` : ''}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {STEPS.map((step, idx) => {
            const reached = currentIdx >= idx;
            return (
              <div key={step.key} className="flex items-center gap-2 sm:flex-col sm:items-start">
                <div className="flex items-center gap-2">
                  {reached ? (
                    <CheckCircle2 className="h-4 w-4 text-neutral-950" />
                  ) : (
                    <Circle className="h-4 w-4 text-neutral-300" />
                  )}
                  <span
                    className={`text-xs font-semibold uppercase ${
                      reached ? 'text-neutral-950' : 'text-neutral-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {statusHistory.length > 0 && (
        <div className="mt-6 border-t border-neutral-100 pt-4">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
            Activity Log
          </p>
          <ul className="mt-3 space-y-2 text-xs text-neutral-600">
            {[...statusHistory].reverse().map((entry, idx) => (
              <li key={idx} className="flex flex-wrap justify-between gap-2">
                <span>
                  <span className="font-semibold text-neutral-900 uppercase">{entry.status}</span>
                  {entry.note ? ` — ${entry.note}` : ''}
                </span>
                <span className="text-[11px] text-neutral-400">
                  {new Date(entry.changedAt).toLocaleString('en-PK', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
