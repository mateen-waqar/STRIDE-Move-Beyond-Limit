import { ALL_SIZES, COLOR_FILTERS, MENS_CATEGORIES } from '../data/products.js';

const PRICE_RANGES = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-20k', label: 'Under PKR 20,000' },
  { id: '20k-26k', label: 'PKR 20,000 – 26,000' },
  { id: 'above-26k', label: 'Above PKR 26,000' },
];

export default function FilterSidebar({
  categories = [],
  selectedCategory,
  onCategoryChange,
  selectedSize,
  onSizeChange,
  selectedColor,
  onColorChange,
  selectedPrice,
  onPriceChange,
  inStockOnly,
  onInStockChange,
  onReset,
}) {
  const categoryNames = categories.length > 0 ? categories.map((c) => c.name) : MENS_CATEGORIES;
  const categoryOptions = ['All', ...categoryNames];

  return (
    <aside className="space-y-8">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
        <h2 className="text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase">
          Filters
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-neutral-500 underline underline-offset-4 hover:text-neutral-950"
        >
          Reset
        </button>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
          Men&rsquo;s Category
        </h3>
        <div className="mt-3 space-y-2">
          {categoryOptions.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`block w-full text-left text-sm transition-colors ${
                selectedCategory === category
                  ? 'font-semibold text-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-950'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div>
        <h3 className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
          Availability
        </h3>
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onInStockChange(e.target.checked)}
            className="h-4 w-4 accent-neutral-950"
          />
          In Stock Only
        </label>
      </div>

      {/* Size */}
      <div>
        <h3 className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
          Shoe Size (UK)
        </h3>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {ALL_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onSizeChange(selectedSize === size ? '' : size)}
              className={`border py-1.5 text-xs font-medium transition-colors ${
                selectedSize === size
                  ? 'border-neutral-950 bg-neutral-950 text-white'
                  : 'border-neutral-300 text-neutral-700 hover:border-neutral-950'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <h3 className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
          Color
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {COLOR_FILTERS.map((color) => (
            <button
              key={color.label}
              type="button"
              onClick={() => onColorChange(selectedColor === color.label ? '' : color.label)}
              className={`border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedColor === color.label
                  ? 'border-neutral-950 bg-neutral-950 text-white'
                  : 'border-neutral-300 text-neutral-700 hover:border-neutral-950'
              }`}
            >
              {color.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <h3 className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
          Price
        </h3>
        <div className="mt-3 space-y-2">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              onClick={() => onPriceChange(range.id)}
              className={`block w-full text-left text-sm transition-colors ${
                selectedPrice === range.id
                  ? 'font-semibold text-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-950'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
