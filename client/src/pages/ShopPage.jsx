import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { fetchPublicCategories, fetchPublicProducts } from '../services/productService.js';
import FilterSidebar from '../components/FilterSidebar.jsx';
import ProductCard from '../components/ProductCard.jsx';
import QuickViewModal from '../components/QuickViewModal.jsx';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('category') || 'All';

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    fetchPublicCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const params = { sort: sortBy };
    if (selectedCategory !== 'All') params.category = selectedCategory;
    if (selectedSize) params.size = selectedSize;
    if (selectedColor) params.color = selectedColor;
    if (inStockOnly) params.inStock = 'true';
    if (selectedPrice === 'under-20k') params.maxPrice = 19999;
    if (selectedPrice === '20k-26k') {
      params.minPrice = 20000;
      params.maxPrice = 26000;
    }
    if (selectedPrice === 'above-26k') params.minPrice = 26001;

    fetchPublicProducts(params)
      .then((items) => {
        if (active) {
          setProducts(items);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load products from the server.');
          setProducts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, selectedSize, selectedColor, selectedPrice, inStockOnly, sortBy, reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  const handleCategoryChange = (category) => {
    const next = new URLSearchParams(searchParams);
    if (category === 'All') {
      next.delete('category');
    } else {
      next.set('category', category);
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSelectedSize('');
    setSelectedColor('');
    setSelectedPrice('all');
    setInStockOnly(false);
    setSortBy('featured');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="bg-white">
      <section className="border-b border-neutral-200 bg-neutral-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
            STRIDE Men&rsquo;s Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
            {selectedCategory === 'All' ? "All Men's Footwear" : `Men's ${selectedCategory}`}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-neutral-600">
            Explore men&rsquo;s sneakers, casual shoes, formal shoes, sports &amp; running shoes,
            boots, and slides.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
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
              Showing <span className="font-semibold text-neutral-950">{products.length}</span>{' '}
              {products.length === 1 ? 'silhouette' : 'silhouettes'}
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
          <div className="hidden lg:block">
            <FilterSidebar
              categories={categories}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              selectedSize={selectedSize}
              onSizeChange={setSelectedSize}
              selectedColor={selectedColor}
              onColorChange={setSelectedColor}
              selectedPrice={selectedPrice}
              onPriceChange={setSelectedPrice}
              inStockOnly={inStockOnly}
              onInStockChange={setInStockOnly}
              onReset={resetFilters}
            />
          </div>

          <div>
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="aspect-[4/5] animate-pulse bg-neutral-100" />
                ))}
              </div>
            ) : error ? (
              <div className="border border-red-200 bg-red-50 px-6 py-12 text-center">
                <AlertCircle className="mx-auto h-6 w-6 text-red-600" />
                <p className="mt-3 text-sm font-medium text-red-800">{error}</p>
                <button
                  type="button"
                  onClick={retryLoad}
                  className="mt-4 inline-flex items-center gap-2 bg-neutral-950 px-5 py-2.5 text-xs font-semibold text-white uppercase"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
                <p className="text-sm font-medium text-neutral-950">
                  No footwear matches your active filters.
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Try clearing one or more filters or publish active products from the Seller Console.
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
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
              categories={categories}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              selectedSize={selectedSize}
              onSizeChange={setSelectedSize}
              selectedColor={selectedColor}
              onColorChange={setSelectedColor}
              selectedPrice={selectedPrice}
              onPriceChange={setSelectedPrice}
              inStockOnly={inStockOnly}
              onInStockChange={setInStockOnly}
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
