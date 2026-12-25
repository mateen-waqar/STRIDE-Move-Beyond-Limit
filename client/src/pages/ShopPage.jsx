import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { PRICE_RANGES } from '../data/products.js';
import { fetchPublicCategories } from '../services/productService.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useProducts } from '../hooks/useProducts.js';
import { pluralize } from '../utils/formatters.js';
import FilterSidebar from '../components/FilterSidebar.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import SortSelect from '../components/SortSelect.jsx';
import Dialog from '../components/ui/Dialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

const FILTER_NAMES = ['search', 'size', 'category', 'price', 'color', 'stock'];

function toApiParams(filters, sort) {
  const range = PRICE_RANGES.find((r) => r.id === filters.price);
  return {
    sort,
    ...(filters.search && { search: filters.search }),
    ...(filters.category && { category: filters.category }),
    ...(filters.size && { size: filters.size }),
    ...(filters.color && { color: filters.color }),
    ...(filters.stock && { inStock: 'true' }),
    ...(range?.minPrice && { minPrice: range.minPrice }),
    ...(range?.maxPrice && { maxPrice: range.maxPrice }),
  };
}

function describeFilter(name, value) {
  if (name === 'price') return PRICE_RANGES.find((r) => r.id === value)?.label;
  if (name === 'stock') return 'In stock';
  if (name === 'search') return `“${value}”`;
  return value;
}

export default function ShopPage() {
  // Filters live in the address, so a filtered page can be shared and survives going back
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters = Object.fromEntries(FILTER_NAMES.map((n) => [n, searchParams.get(n) || '']));
  const sort = searchParams.get('sort') || 'featured';
  const active = FILTER_NAMES.filter((n) => filters[n] && describeFilter(n, filters[n]));
  const { products, loading, error, retry } = useProducts(toApiParams(filters, sort));

  useEffect(() => {
    fetchPublicCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  const setParam = (name, value) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true, preventScrollReset: true }
    );
  };

  const clearFilters = () =>
    setSearchParams(sort === 'featured' ? {} : { sort }, { replace: true });

  const title = `${filters.category || 'All shoes'}${filters.size ? ` in ${filters.size}` : ''}`;
  usePageTitle(title);
  const sidebar = <FilterSidebar categories={categories} filters={filters} onChange={setParam} />;

  return (
    <div className="shell py-8 lg:py-12">
      <PageHeader title={title} />

      <div className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setFiltersOpen(true)} className="btn lg:hidden">
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            Filters{active.length > 0 && ` (${active.length})`}
          </button>
          <p role="status" className="hidden text-body sm:block">
            {loading ? 'Loading…' : pluralize(products.length, 'style')}
          </p>
        </div>
        <SortSelect value={sort} onChange={(value) => setParam('sort', value)} />
      </div>

      {active.length > 0 && (
        <ul className="mb-6 flex flex-wrap items-center gap-2" aria-label="Filters in use">
          {active.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => setParam(name, '')}
                aria-label={`Remove filter: ${describeFilter(name, filters[name])}`}
                className="flex min-h-10 items-center gap-2 rounded-chip bg-ink px-3 font-semibold text-white hover:opacity-80"
              >
                {describeFilter(name, filters[name])}
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={clearFilters} className="link min-h-10 px-2">
              Clear all
            </button>
          </li>
        </ul>
      )}

      <div className="grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block">
          {sidebar}
        </aside>
        <ProductGrid
          columns={3}
          products={products}
          loading={loading}
          error={error}
          onRetry={retry}
          empty={
            <EmptyState
              title="No pairs match"
              text="Try another size or remove a filter. New shoes are added as they come in."
              action="Clear filters"
              onAction={clearFilters}
            />
          }
        />
      </div>

      {filtersOpen && (
        <Dialog
          label="Filters"
          onClose={() => setFiltersOpen(false)}
          className="m-0 h-dvh w-[min(24rem,100vw)]"
        >
          <div className="flex h-full flex-col">
            <h2 className="display border-b border-line px-5 py-4 text-3xl">Filters</h2>
            <div className="flex-1 overflow-y-auto px-5 pt-1 pb-6">{sidebar}</div>
            <div className="flex gap-2 border-t border-line p-4">
              <button
                type="button"
                onClick={clearFilters}
                disabled={active.length === 0}
                className="btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="btn btn-primary flex-1"
              >
                {loading ? 'Loading…' : `Show ${pluralize(products.length, 'style')}`}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
