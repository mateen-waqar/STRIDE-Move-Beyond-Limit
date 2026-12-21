import { useMemo, useState } from 'react';
import { PRODUCTS } from '../data/products.js';
import ProductCard from '../components/ProductCard.jsx';
import QuickViewModal from '../components/QuickViewModal.jsx';

const CATEGORY_CONFIG = {
  men: {
    eyebrow: "Men's Footwear",
    title: "Men's Collection",
    description:
      'Carbon-plated distance runners, stability trainers, and monochrome leather sneakers engineered for men.',
    bannerImage:
      'https://images.unsplash.com/photo-1535709718101-fc0f03ce7ffa?auto=format&fit=crop&w=1500&q=80',
    filter: (p) => p.gender === 'men' || p.gender === 'unisex',
  },
  women: {
    eyebrow: "Women's Footwear",
    title: "Women's Collection",
    description:
      'Anatomically sculpted road runners, studio trainers, and refined everyday sneakers built for effortless motion.',
    bannerImage:
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1500&q=80',
    filter: (p) => p.gender === 'women' || p.gender === 'unisex',
  },
  'new-arrivals': {
    eyebrow: 'Season 01 Drop',
    title: 'New Arrivals',
    description:
      'The latest STRIDE releases featuring supercritical cushioning, engineered knit uppers, and fresh colorways.',
    bannerImage:
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1500&q=80',
    filter: (p) => p.isNewArrival,
  },
};

export default function CategoryPage({ mode }) {
  const config = CATEGORY_CONFIG[mode] || CATEGORY_CONFIG['new-arrivals'];
  const [sortBy, setSortBy] = useState('featured');
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const products = useMemo(() => {
    const base = PRODUCTS.filter(config.filter);
    if (sortBy === 'price-asc') return [...base].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...base].sort((a, b) => b.price - a.price);
    return base;
  }, [config.filter, sortBy]);

  return (
    <div className="bg-white">
      {/* Category Banner */}
      <section className="relative overflow-hidden bg-neutral-950 text-white">
        <img
          src={config.bannerImage}
          alt={config.title}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-neutral-300 uppercase">
            {config.eyebrow}
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{config.title}</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-200">
            {config.description}
          </p>
        </div>
      </section>

      {/* Product Grid */}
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
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>

        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={setQuickViewProduct}
            />
          ))}
        </div>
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
