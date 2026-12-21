import { Eye, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPKR, handleImageFallback } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';

export default function ProductCard({ product, onQuickView }) {
  const { isWishlisted, toggleWishlist } = useStorefront();
  const productId = product._id || product.id;
  const categoryLabel = product.category?.name || product.category || 'Footwear';
  const wishlisted = isWishlisted(productId);

  return (
    <article className="group flex flex-col bg-white">
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
        <Link to={`/product/${productId}`} className="block h-full w-full">
          <img
            src={product.images?.[0]}
            alt={product.name}
            loading="lazy"
            onError={handleImageFallback}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {product.featured && (
          <span className="absolute top-3 left-3 bg-neutral-950 px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] text-white uppercase">
            Featured
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center bg-white/90 text-neutral-900 transition-colors hover:bg-neutral-950 hover:text-white"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>

        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="absolute right-3 bottom-3 left-3 flex items-center justify-center gap-2 bg-white/95 py-2.5 text-[11px] font-semibold tracking-[0.16em] text-neutral-950 uppercase opacity-0 transition-all duration-200 group-hover:opacity-100 hover:bg-neutral-950 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            Quick View
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between pt-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] tracking-[0.14em] text-neutral-500 uppercase">
              {categoryLabel}
            </span>
            <div className="flex items-center gap-1">
              {(product.colors || []).slice(0, 3).map((color) => (
                <span
                  key={color.name}
                  title={color.name}
                  className="h-2.5 w-2.5 rounded-full border border-neutral-300"
                  style={{ backgroundColor: color.hex || '#171717' }}
                />
              ))}
            </div>
          </div>

          <Link
            to={`/product/${productId}`}
            className="mt-1 block text-sm font-medium text-neutral-950 transition-colors hover:text-neutral-600"
          >
            {product.name}
          </Link>
        </div>

        <p className="mt-2 text-sm font-semibold text-neutral-900">{formatPKR(product.price)}</p>
      </div>
    </article>
  );
}
