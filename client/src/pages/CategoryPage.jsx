import { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { fetchPublicProducts } from '../services/productService.js';
import ProductCard from '../components/ProductCard.jsx';
import QuickViewModal from '../components/QuickViewModal.jsx';

export default function CategoryPage() {
  const [sortBy, setSortBy] = useState('newest');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    let active = true;
    fetchPublicProducts({ sort: sortBy })
      .then((items) => {
        if (active) {
          setProducts(items);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load new arrivals.');
          setProducts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sortBy, reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="bg-white">
      <section className="relative overflow-hidden bg-neutral-950 text-white">
        <img
          src="https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1500&q=80"
          alt="STRIDE Men's New Arrivals"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-neutral-300 uppercase">
            Men&rsquo;s Footwear &bull; Season 01 Drop
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">New Arrivals</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-200">
            The latest STRIDE men&rsquo;s silhouettes featuring supercritical cushioning, full-grain
            leather, and engineered knit uppers.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between border-b border-neutral-200 pb-4">
          <p className="text-xs text-neutral-500">
            <span className="font-semibold text-neutral-950">{products.length}</span> silhouettes
          </p>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-950 focus:border-neutral-950 focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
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
          <div className="border border-neutral-200 bg-neutral-50 px-6 py-16 text-center text-xs text-neutral-500">
            No active men&rsquo;s footwear releases found yet.
          </div>
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </section>

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}
