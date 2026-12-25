/** The wear grade the seller gave a pair, out of 10. */
export default function ConditionScore({ value, className = '' }) {
  if (!value) return null;
  return (
    <span
      className={`figure inline-block bg-tag px-1.5 py-1 text-[17px] whitespace-nowrap text-ink ${className}`}
    >
      <span className="sr-only">Condition </span>
      {value}/10
    </span>
  );
}
