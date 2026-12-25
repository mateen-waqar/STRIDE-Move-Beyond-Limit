import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { describeSizes, formatPKR, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import { tiltHandlers } from '../utils/tilt.js';
import { useStorefront } from '../hooks/useStorefront.js';
import ConditionScore from './ConditionScore.jsx';

export default function ProductCard({ product, onQuickView }) {
  const { isWishlisted, toggleWishlist } = useStorefront();
  const productId = product._id || product.id;
  const wishlisted = isWishlisted(productId);
  const reduced = product.compareAtPrice > product.price;

  return (
    <article className="tilt group relative flex min-w-0 flex-col" {...tiltHandlers}>
      <div className="tilt-plane relative rounded-chip">
        <div className="aspect-square overflow-hidden rounded-chip bg-photo">
          <img
            {...productImage(product.images?.[0], '(min-width: 1024px) 25vw, 50vw')}
            alt=""
            loading="lazy"
            onError={handleImageFallback}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.07]"
          />
        </div>
        <ConditionScore
          value={product.condition}
          className="tilt-raised absolute bottom-3 left-3"
        />
      </div>

      {/* Same square as the photo, above the card-wide link so the buttons can be pressed */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-square">
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-pressed={wishlisted}
          aria-label={`Save ${product.name} to wishlist`}
          className="icon-btn pointer-events-auto absolute top-2 right-2 bg-white text-ink"
        >
          <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view: ${product.name}`}
            className="btn pointer-events-auto absolute right-3 bottom-3 hidden min-h-10 px-3 py-1.5 text-[15px] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 lg:flex [@media(hover:none)]:hidden"
          >
            Quick view
          </button>
        )}
      </div>

      <h3 className="mt-4 leading-snug font-semibold break-words">
        {/* Stretched over the card, so the photo and text are one large tap target */}
        <Link
          to={`/product/${productId}`}
          className="after:absolute after:inset-0 hover:underline hover:decoration-2 hover:underline-offset-4"
        >
          {product.name}
        </Link>
      </h3>
      <p className="figure mt-1.5 text-[1.75rem] sm:text-[2rem]">
        {formatPKR(product.price)}
        {reduced && (
          <s className="ml-2 text-lg font-semibold text-body">
            <span className="sr-only">Was </span>
            {formatPKR(product.compareAtPrice)}
          </s>
        )}
      </p>
      <p className="mt-1.5 text-[15px] text-body">{describeSizes(product.sizes)}</p>
    </article>
  );
}
