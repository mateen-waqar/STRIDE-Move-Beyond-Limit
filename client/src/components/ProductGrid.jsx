import { useState } from 'react';
import Notice from './ui/Notice.jsx';
import ProductCard from './ProductCard.jsx';
import QuickViewModal from './QuickViewModal.jsx';

const COLUMNS = {
  4: 'grid-cols-2 lg:grid-cols-4',
  3: 'grid-cols-2 xl:grid-cols-3',
};

/** Product cards with their loading, error and empty states, plus the quick view window. */
export default function ProductGrid({ products, loading, error, onRetry, empty, columns = 4 }) {
  const [quickView, setQuickView] = useState(null);
  const grid = `grid gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12 ${COLUMNS[columns]}`;

  if (error) return <Notice onRetry={onRetry}>{error}</Notice>;

  if (loading && products.length === 0) {
    return (
      <div className={grid} role="status" aria-label="Loading shoes">
        {Array.from({ length: columns * 2 }, (_, n) => (
          <div key={n}>
            <div className="skeleton aspect-square" />
            <div className="skeleton mt-3 h-6 w-1/2" />
            <div className="skeleton mt-3 h-4 w-4/5" />
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) return empty;

  return (
    <>
      <div
        aria-busy={loading}
        className={`${grid} transition-opacity ${loading ? 'opacity-50' : ''}`}
      >
        {products.map((product) => (
          <ProductCard key={product._id} product={product} onQuickView={setQuickView} />
        ))}
      </div>
      {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
    </>
  );
}
