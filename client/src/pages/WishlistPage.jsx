import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { formatPKR } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';

export default function WishlistPage() {
  const { wishlistProducts, toggleWishlist, addToCart } = useStorefront();

  const handleMoveToBag = (product) => {
    addToCart(product);
    toggleWishlist(product.id);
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
            {wishlistProducts.map((product) => (
              <div key={product.id} className="flex flex-col border border-neutral-200 bg-white">
                <Link to={`/product/${product.id}`} className="aspect-[4/5] bg-neutral-100">
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] tracking-[0.14em] text-neutral-500 uppercase">
                      {product.category}
                    </p>
                    <Link
                      to={`/product/${product.id}`}
                      className="mt-1 block text-sm font-medium text-neutral-950"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1.5 text-sm font-semibold text-neutral-900">
                      {formatPKR(product.price)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMoveToBag(product)}
                      className="flex flex-1 items-center justify-center gap-1.5 bg-neutral-950 py-2.5 text-[11px] font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Remove from wishlist"
                      className="flex h-9 w-9 items-center justify-center border border-neutral-300 text-neutral-600 hover:border-neutral-950 hover:text-neutral-950"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
