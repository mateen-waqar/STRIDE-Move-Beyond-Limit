import { ALL_SIZES, COLOR_FILTERS, MENS_CATEGORIES, PRICE_RANGES } from '../data/products.js';

function FilterGroup({ title, children }) {
  return (
    <fieldset className="border-line not-first:border-t not-first:pt-5">
      <legend className="float-left mb-3 w-full font-bold">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

/** Shop filters. `filters` holds the current values and `onChange(name, value)` updates one. */
export default function FilterSidebar({ categories = [], filters, onChange }) {
  const categoryNames = categories.length > 0 ? categories.map((c) => c.name) : MENS_CATEGORIES;
  const toggle = (name, value) => onChange(name, filters[name] === value ? '' : value);

  return (
    <div className="space-y-6">
      <FilterGroup title="UK size">
        <div className="grid grid-cols-4 gap-2">
          {ALL_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              aria-label={size}
              aria-pressed={filters.size === size}
              onClick={() => toggle('size', size)}
              className="option figure px-1 text-[1.375rem]"
            >
              {size.replace('UK ', '')}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Type">
        <div className="flex flex-wrap gap-2">
          {categoryNames.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filters.category === category}
              onClick={() => toggle('category', category)}
              className="option"
            >
              {category}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Price">
        <div className="flex flex-col gap-2">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              aria-pressed={filters.price === range.id}
              onClick={() => toggle('price', range.id)}
              className="option justify-start"
            >
              {range.label}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Colour">
        <div className="flex flex-wrap gap-2">
          {COLOR_FILTERS.map((color) => (
            <button
              key={color}
              type="button"
              aria-pressed={filters.color === color}
              onClick={() => toggle('color', color)}
              className="option"
            >
              {color}
            </button>
          ))}
        </div>
      </FilterGroup>

      <div className="border-t border-line pt-4">
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={filters.stock === 'in'}
            onChange={(e) => onChange('stock', e.target.checked ? 'in' : '')}
            className="h-5 w-5 accent-ink"
          />
          Hide sold out pairs
        </label>
      </div>
    </div>
  );
}
