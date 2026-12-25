const TONES = {
  pending: 'bg-tag text-ink',
  confirmed: 'bg-sky-100 text-sky-900',
  processing: 'bg-sky-100 text-sky-900',
  shipped: 'bg-violet-100 text-violet-900',
  delivered: 'bg-green-100 text-green-900',
  active: 'bg-green-100 text-green-900',
  cancelled: 'bg-red-100 text-red-900',
  archived: 'bg-red-100 text-red-900',
};

/** Order, product or category status. Unknown and quiet states fall back to grey. */
export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-block px-2.5 py-1 text-[13px] leading-none font-semibold capitalize ${
        TONES[status] || 'bg-neutral-200 text-neutral-800'
      } ${className}`}
    >
      {status}
    </span>
  );
}
