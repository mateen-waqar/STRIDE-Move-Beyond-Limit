import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { COLOR_FILTERS, PRODUCTS } from '../data/products.js';
import FilterSidebar from '../components/FilterSidebar.jsx';
import ProductCard from '../components/ProductCard.jsx';
import QuickViewModal from '../components/QuickViewModal.jsx';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    if (category === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', category);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedSize('');
    setSelectedColor('');
    setSelectedPrice('all');
    setSortBy('featured');
    searchParams.delete('category');
    setSearchParams(searchParams, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const colorRule = COLOR_FILTERS.find((c) => c.label === selectedColor);

    const list = PRODUCTS.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }

      if (
        selectedSize &&
        !product.sizes.some((s) => s.size === selectedSize && s.available)
      ) {
        return false;
      }

      if (colorRule) {
        const matchesColor = product.colors.some((c) =>
          colorRule.match.some((keyword) => c.name.toLowerCase().includes(keyword))
        );
        if (!matchesColor) return false;
      }

      if (selectedPrice === 'under-20k' && product.price >= 20000) return false;
      if (selectedPrice === '20k-26k' && (product.price < 20000 || product.price > 26000)) {
        return false;
      }
      if (selectedPrice === 'above-26k' && product.price <= 26000) return false;

      return true;
    });

    if (sortBy === 'newest') {
      return [...list].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [selectedCategory, selectedSize, selectedColor, selectedPrice, sortBy]);

  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="border-b border-neutral-200 bg-neutral-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
            STRIDE Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
            All Footwear
          </h1>
          <p className="mt-2 max-w-xl text-sm text-neutral-600">
            Explore running, training, casual, and lifestyle silhouettes built for performance and
            everyday precision.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Toolbar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex items-center gap-2 border border-neutral-300 px-3.5 py-2 text-xs font-medium text-neutral-900 lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>
            <p className="text-xs text-neutral-500">
              Showing <span className="font-semibold text-neutral-950">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'silhouette' : 'silhouettes'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-neutral-500">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-950 focus:border-neutral-950 focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          {/* Desktop Filters */}
          <div className="hidden lg:block">
            <FilterSidebar
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              selectedSize={selectedSize}
              onSizeChange={setSelectedSize}
              selectedColor={selectedColor}
              onColorChange={setSelectedColor}
              selectedPrice={selectedPrice}
              onPriceChange={setSelectedPrice}
              onReset={resetFilters}
            />
          </div>

          {/* Product Grid */}
          <div>
            {filteredProducts.length === 0 ? (
              <div className="border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
                <p className="text-sm font-medium text-neutral-950">
                  No footwear matches your active filters.
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Try clearing one or more filters to explore the full collection.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 bg-neutral-950 px-5 py-2.5 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-neutral-800"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/50 lg:hidden">
          <div className="h-full w-80 max-w-full overflow-y-auto bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-[0.18em] uppercase">Refine</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterSidebar
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              selectedSize={selectedSize}
              onSizeChange={setSelectedSize}
              selectedColor={selectedColor}
              onColorChange={setSelectedColor}
              selectedPrice={selectedPrice}
              onPriceChange={setSelectedPrice}
              onReset={resetFilters}
            />
          </div>
          <div className="flex-1" onClick={() => setMobileFiltersOpen(false)} />
        </div>
      )}

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}
