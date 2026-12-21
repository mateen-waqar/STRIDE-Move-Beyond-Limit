import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { formatPKR } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';

export default function WishlistPage() {
  const { wishlistProducts, toggleWishlist, addToCart } = useStorefront();
  const [selectedSizes, setSelectedSizes] = useState({});
  const [feedback, setFeedback] = useState('');

  const handleMoveToBag = async (product) => {
    const productId = product._id || product.id;
    const availableSizes = (product.sizes || []).filter((s) =>
      s.stock !== undefined ? s.stock > 0 : s.available
    );
    const chosenSize = selectedSizes[productId] || availableSizes[0]?.size;

    if (!chosenSize) {
      setFeedback(`"${product.name}" is currently out of stock.`);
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
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
            Saved Items
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
            Wishlist ({wishlistProducts.length})
          </h1>
        </div>

        {feedback && (
          <div className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {feedback}
          </div>
        )}

        {wishlistProducts.length === 0 ? (
          <div className="my-12 border border-neutral-200 bg-neutral-50 px-6 py-20 text-center">
            <Heart className="mx-auto h-8 w-8 text-neutral-400" />
            <h2 className="mt-4 text-base font-medium text-neutral-950">
              Your wishlist is currently empty
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Save your favorite STRIDE silhouettes here while you browse.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-neutral-800"
            >
              Explore Footwear
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {wishlistProducts.map((product) => {
              const productId = product._id || product.id;
              const categoryLabel = product.category?.name || product.category || 'Footwear';
              const availableSizes = (product.sizes || []).filter((s) =>
                s.stock !== undefined ? s.stock > 0 : s.available
              );
              const currentSize = selectedSizes[productId] || availableSizes[0]?.size || '';

              return (
                <div key={productId} className="flex flex-col border border-neutral-200 bg-white">
                  <Link to={`/product/${productId}`} className="aspect-[4/5] bg-neutral-100">
                    <img
                      src={product.images?.[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-[11px] tracking-[0.14em] text-neutral-500 uppercase">
                        {categoryLabel}
                      </p>
                      <Link
                        to={`/product/${productId}`}
                        className="mt-1 block text-sm font-medium text-neutral-950"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1.5 text-sm font-semibold text-neutral-900">
                        {formatPKR(product.price)}
                      </p>

                      {availableSizes.length > 0 && (
                        <select
                          value={currentSize}
                          onChange={(e) =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [productId]: e.target.value,
                            }))
                          }
                          aria-label={`Select size for ${product.name}`}
                          className="mt-3 w-full border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-neutral-950 focus:outline-none"
                        >
                          {availableSizes.map((s) => (
                            <option key={s.size} value={s.size}>
                              {s.size}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={availableSizes.length === 0}
                        onClick={() => handleMoveToBag(product)}
                        className="flex flex-1 items-center justify-center gap-1.5 bg-neutral-950 py-2.5 text-[11px] font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 disabled:bg-neutral-300"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {availableSizes.length === 0 ? 'Out of Stock' : 'Move to Bag'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        aria-label="Remove from wishlist"
                        className="flex h-9 w-9 items-center justify-center border border-neutral-300 text-neutral-600 hover:border-neutral-950 hover:text-neutral-950"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
