const OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

export default function SortSelect({ value, onChange }) {
  return (
    <label className="flex items-center gap-2.5">
      <span className="sr-only sm:not-sr-only sm:text-[15px]">Sort by</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field w-auto cursor-pointer"
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
