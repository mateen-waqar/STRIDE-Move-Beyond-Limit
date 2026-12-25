import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPKR, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import { useStorefront } from '../hooks/useStorefront.js';
import ConditionScore from './ConditionScore.jsx';

/** Sizes in stock, written the way they appear on a shoebox: "UK 7, 8, 9". */
function describeSizes(sizes = []) {
  const inStock = sizes.filter((s) => (s.stock !== undefined ? s.stock > 0 : s.available));
  if (inStock.length === 0) return 'Sold out';
  return `UK ${inStock.map((s) => s.size.replace(/^UK\s*/i, '')).join(', ')}`;
}

export default function ProductCard({ product, onQuickView }) {
  const { isWishlisted, toggleWishlist } = useStorefront();
  const productId = product._id || product.id;
  const wishlisted = isWishlisted(productId);
  const reduced = product.compareAtPrice > product.price;

  return (
    <article className="group relative flex min-w-0 flex-col">
      <div className="relative aspect-square overflow-hidden bg-photo">
        <img
          {...productImage(product.images?.[0], '(min-width: 1024px) 25vw, 50vw')}
          alt=""
          loading="lazy"
          onError={handleImageFallback}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view: ${product.name}`}
            className="btn btn-primary absolute inset-x-3 bottom-3 z-10 hidden opacity-0 group-hover:opacity-100 focus-visible:opacity-100 lg:flex [@media(hover:none)]:hidden"
          >
            Quick view
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => toggleWishlist(product)}
        aria-pressed={wishlisted}
        aria-label={`Save ${product.name} to wishlist`}
        className="icon-btn absolute top-0 right-0 z-10 bg-white"
      >
        <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
      </button>

      <div className="flex items-center justify-between gap-2 border-b border-line py-2.5">
        <p className="figure text-[1.375rem] sm:text-[1.625rem]">
          {formatPKR(product.price)}
          {reduced && (
            <s className="ml-2 text-base font-medium text-body">
              <span className="sr-only">Was </span>
              {formatPKR(product.compareAtPrice)}
            </s>
          )}
        </p>
        <ConditionScore value={product.condition} />
      </div>

      <h3 className="mt-2.5 leading-snug font-semibold break-words">
        {/* Stretched over the card, so the photo and text are one large tap target */}
        <Link
          to={`/product/${productId}`}
          className="after:absolute after:inset-0 hover:underline hover:decoration-2 hover:underline-offset-4"
        >
          {product.name}
        </Link>
      </h3>
      <p className="mt-1 text-[15px] text-body">{describeSizes(product.sizes)}</p>
    </article>
  );
}
