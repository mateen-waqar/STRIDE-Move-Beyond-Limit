import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Heart, Minus, Plus, ShoppingBag } from 'lucide-react';
import { PRODUCTS } from '../data/products.js';
import { formatPKR } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';
import ProductCard from '../components/ProductCard.jsx';

export default function ProductDetailPage() {
  const { id } = useParams();
  const product = useMemo(() => PRODUCTS.find((p) => p.id === id), [id]);

  const { addToCart, isWishlisted, toggleWishlist } = useStorefront();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
          Not Found
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-neutral-950">
          Footwear silhouette not found
        </h1>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const currentColor = selectedColor || product.colors[0]?.name;
  const currentSize =
    selectedSize || product.sizes.find((s) => s.available)?.size || product.sizes[0]?.size;
  const wishlisted = isWishlisted(product.id);

  const relatedProducts = PRODUCTS.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.collection === product.collection)
  ).slice(0, 4);

  const handleAddToBag = () => {
    addToCart(product, currentSize, currentColor, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="mb-8 flex items-center gap-2 text-xs text-neutral-500">
          <Link to="/" className="hover:text-neutral-950">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-neutral-950">
            Shop
          </Link>
          <span>/</span>
          <span className="text-neutral-950">{product.name}</span>
        </nav>

        <div className="grid gap-12 lg:grid-cols-12">
          {/* Images */}
          <div className="space-y-4 lg:col-span-7">
            <div className="aspect-[4/3] overflow-hidden bg-neutral-100">
              <img
                src={product.images[activeImageIdx] || product.images[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-square overflow-hidden border bg-neutral-100 ${
                      activeImageIdx === idx ? 'border-neutral-950' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
              {product.category} &bull; {product.collection} Series
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
              {product.name}
            </h1>
            <p className="mt-1 text-sm text-neutral-500">{product.subtitle}</p>
            <p className="mt-4 text-xl font-semibold text-neutral-950">
              {formatPKR(product.price)}
            </p>

            {/* Colors */}
            <div className="mt-8">
              <p className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
                Color: <span className="font-normal text-neutral-500">{currentColor}</span>
              </p>
              <div className="mt-3 flex items-center gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color.name)}
                    title={color.name}
                    className={`h-8 w-8 rounded-full border p-0.5 ${
                      currentColor === color.name
                        ? 'border-neutral-950 ring-1 ring-neutral-950'
                        : 'border-neutral-300'
                    }`}
                  >
                    <span
                      className="block h-full w-full rounded-full"
                      style={{ backgroundColor: color.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div className="mt-8">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase">
                  Select Size
                </p>
                <span className="text-xs text-neutral-500">UK Sizing</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {product.sizes.map((s) => (
                  <button
                    key={s.size}
                    type="button"
                    disabled={!s.available}
                    onClick={() => setSelectedSize(s.size)}
                    className={`border py-2.5 text-xs font-medium transition-colors ${
                      !s.available
                        ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 line-through'
                        : currentSize === s.size
                          ? 'border-neutral-950 bg-neutral-950 text-white'
                          : 'border-neutral-300 text-neutral-900 hover:border-neutral-950'
                    }`}
                  >
                    {s.size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="mt-8 flex items-center gap-4">
              <div className="flex items-center border border-neutral-300">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-11 w-10 items-center justify-center text-neutral-700 hover:bg-neutral-100"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="flex h-11 w-10 items-center justify-center text-neutral-700 hover:bg-neutral-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBag}
                className="flex h-11 flex-1 items-center justify-center gap-2 bg-neutral-950 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    Added to Bag
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    Add to Cart
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`flex h-11 w-11 items-center justify-center border transition-colors ${
                  wishlisted
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-300 text-neutral-900 hover:border-neutral-950'
                }`}
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Description */}
            <div className="mt-10 border-t border-neutral-200 pt-6">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Overview
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">{product.description}</p>
            </div>

            {/* Specifications */}
            <div className="mt-8 border-t border-neutral-200 pt-6">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Specifications
              </h2>
              <dl className="mt-3 divide-y divide-neutral-100 text-xs">
                {Object.entries(product.specifications).map(([key, val]) => (
                  <div key={key} className="flex justify-between gap-4 py-2.5">
                    <dt className="font-medium text-neutral-500 capitalize">{key}</dt>
                    <dd className="text-right text-neutral-900">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-neutral-200 pt-14">
            <h2 className="text-xl font-semibold tracking-tight text-neutral-950">
              Related Silhouettes
            </h2>
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
