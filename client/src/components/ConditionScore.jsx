/** The wear grade the seller gave a pair, out of 10. */
export default function ConditionScore({ value, className = '' }) {
  if (!value) return null;
  return (
    <span
      className={`figure inline-block rounded-chip bg-ink px-2 py-1.5 text-xl whitespace-nowrap text-white ${className}`}
    >
      <span className="sr-only">Condition </span>
      {value}/10
    </span>
  );
}
