import { Check } from 'lucide-react';
import { formatDate } from '../utils/formatters.js';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

function ClosedNote({ status, cancellation }) {
  return (
    <div className="rounded-chip bg-red-50 px-5 py-4 text-red-900">
      <p className="text-lg font-semibold">This order was {status}</p>
      {cancellation?.cancelledAt && <p>{formatDate(cancellation.cancelledAt, { time: true })}</p>}
      {cancellation?.reason && <p>Reason: {cancellation.reason}</p>}
    </div>
  );
}

function Steps({ current }) {
  return (
    <ol className="grid gap-1 sm:grid-cols-5">
      {STEPS.map((step, index) => {
        const reached = index <= current;
        return (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className={`flex items-center justify-between gap-2 rounded-chip px-4 py-3 font-semibold capitalize ${
              index === current
                ? 'bg-oxblood text-white'
                : reached
                  ? 'bg-ink text-white'
                  : 'bg-photo text-body'
            }`}
          >
            {step}
            {reached && <Check className="h-5 w-5 shrink-0" aria-label="Done" />}
          </li>
        );
      })}
    </ol>
  );
}

export default function OrderStatusTimeline({ currentStatus, statusHistory = [], cancellation }) {
  return (
    <section aria-label="Order progress">
      {['cancelled', 'returned'].includes(currentStatus) ? (
        <ClosedNote status={currentStatus} cancellation={cancellation} />
      ) : (
        <Steps current={STEPS.indexOf(currentStatus)} />
      )}

      {statusHistory.length > 0 && (
        <details className="mt-4">
          <summary className="link inline-block py-2">Order history</summary>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {[...statusHistory].reverse().map((entry) => (
              <li
                key={`${entry.status}-${entry.changedAt}`}
                className="flex flex-wrap justify-between gap-x-6 py-3"
              >
                <span className="min-w-0 break-words">
                  <span className="font-semibold capitalize">{entry.status}</span>
                  {entry.note && <span className="text-body">: {entry.note}</span>}
                </span>
                <span className="text-body">{formatDate(entry.changedAt, { time: true })}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
