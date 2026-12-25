import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPKR, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import { useStorefront } from '../hooks/useStorefront.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import Notice from '../components/ui/Notice.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

export default function WishlistPage() {
  const {
    wishlistProducts,
    isWishlistReady,
    wishlistError,
    refreshWishlist,
    toggleWishlist,
    addToCart,
  } = useStorefront();
  const [selectedSizes, setSelectedSizes] = useState({});
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (isWishlistReady) refreshWishlist();
  }, [isWishlistReady, refreshWishlist]);

  if (!isWishlistReady) {
    return (
      <div className="shell py-12">
        {wishlistError ? (
          <Notice>{wishlistError}</Notice>
        ) : (
          <p role="status">Loading your wishlist…</p>
        )}
      </div>
    );
  }

  const handleMoveToBag = async (product) => {
    const productId = product._id || product.id;
    const availableSizes = (product.sizes || []).filter((s) =>
      s.stock !== undefined ? s.stock > 0 : s.available
    );
    const chosenSize = selectedSizes[productId] || availableSizes[0]?.size;

    if (!chosenSize) {
      setFeedback(`${product.name} is sold out.`);
      return;
    }

    const res = await addToCart(product, chosenSize, product.colors?.[0]?.name, 1);
    if (res?.success) {
      setFeedback('');
      await toggleWishlist(product);
    } else if (res?.message) {
      setFeedback(res.message);
    }
  };

  return (
    <div className="shell py-8 pb-14 lg:py-12 lg:pb-20">
      <PageHeader title="Wishlist" />

      {feedback && <Notice className="mt-6">{feedback}</Notice>}

      {wishlistProducts.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Nothing saved yet"
            text="Tap the heart on any pair to keep it here."
            to="/shop"
            action="See all shoes"
          />
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {wishlistProducts.map((product) => {
            const productId = product._id || product.id;
            const availableSizes = (product.sizes || []).filter((s) =>
              s.stock !== undefined ? s.stock > 0 : s.available
            );
            const soldOut = availableSizes.length === 0;

            return (
              <li key={productId} className="flex min-w-0 flex-col">
                <Link to={`/product/${productId}`} className="group">
                  <img
                    {...productImage(product.images?.[0], '(min-width: 1024px) 25vw, 50vw')}
                    alt=""
                    onError={handleImageFallback}
                    className="aspect-square w-full rounded-chip bg-photo object-cover"
                  />
                  <span className="mt-3 block font-semibold break-words group-hover:underline">
                    {product.name}
                  </span>
                </Link>
                <p className="figure mt-1.5 text-[1.75rem]">{formatPKR(product.price)}</p>
                <div className="mt-auto space-y-2 pt-4">
                  {!soldOut && (
                    <select
                      value={selectedSizes[productId] || availableSizes[0].size}
                      onChange={(e) =>
                        setSelectedSizes((prev) => ({ ...prev, [productId]: e.target.value }))
                      }
                      aria-label={`Size for ${product.name}`}
                      className="field"
                    >
                      {availableSizes.map((s) => (
                        <option key={s.size} value={s.size}>
                          {s.size}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={soldOut}
                    onClick={() => handleMoveToBag(product)}
                    className="btn btn-primary w-full px-2"
                  >
                    {soldOut ? 'Sold out' : 'Move to bag'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    aria-label={`Remove ${product.name}`}
                    className="link min-h-11 w-full"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
