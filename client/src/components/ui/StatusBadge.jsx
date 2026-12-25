const TONES = {
  pending: 'bg-[#f1d9d4] text-[#6b241e]',
  confirmed: 'bg-sky-100 text-sky-900',
  processing: 'bg-sky-100 text-sky-900',
  shipped: 'bg-violet-100 text-violet-900',
  delivered: 'bg-green-100 text-green-900',
  active: 'bg-green-100 text-green-900',
  'in stock': 'bg-green-100 text-green-900',
  low: 'bg-amber-100 text-amber-900',
  'sold out': 'bg-red-100 text-red-900',
  cancelled: 'bg-red-100 text-red-900',
  returned: 'bg-red-100 text-red-900',
  archived: 'bg-red-100 text-red-900',
};

/** Order, product, category or stock status. Unknown and quiet states fall back to grey. */
export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-block rounded-chip px-2.5 py-1 text-[13px] leading-none font-semibold whitespace-nowrap first-letter:uppercase ${
        TONES[status] || 'bg-photo text-ink'
      } ${className}`}
    >
      {status}
    </span>
  );
}
