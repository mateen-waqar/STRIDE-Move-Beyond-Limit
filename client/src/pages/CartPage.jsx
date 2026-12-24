import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatPKR } from '../utils/formatters.js';
import { useAuth } from '../hooks/useAuth.js';
import { useStorefront } from '../hooks/useStorefront.js';

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const {
    cart,
    cartSubtotal,
    shippingFee,
    cartTotal,
    cartError,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    storeSettings,
    refreshStoreSettings,
  } = useStorefront();
  const navigate = useNavigate();
  const alwaysFreeShipping =
    storeSettings.shippingFee === 0 || storeSettings.freeShippingThreshold === 0;

  useEffect(() => {
    refreshStoreSettings();
  }, [refreshStoreSettings]);

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between border-b border-neutral-200 pb-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
              Your Selection
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
              Shopping Bag
            </h1>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs text-neutral-500 underline underline-offset-4 hover:text-neutral-950"
            >
              Clear Bag
            </button>
          )}
        </div>

        {cartError && (
          <div className="mt-6 flex items-center gap-2 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{cartError}</span>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="my-12 border border-neutral-200 bg-neutral-50 px-6 py-20 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-neutral-400" />
            <h2 className="mt-4 text-base font-medium text-neutral-950">
              Your shopping bag is empty
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Add footwear from our latest collection to get started.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-neutral-800"
            >
              Shop Footwear
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-12 lg:grid-cols-12">
            <div className="divide-y divide-neutral-200 lg:col-span-8">
              {cart.map((item) => {
                const itemId = item._id || item.key;
                return (
                  <div key={itemId} className="flex gap-5 py-6 first:pt-0">
                    <Link
                      to={`/product/${item.productId}`}
                      className="h-28 w-24 shrink-0 bg-neutral-100"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex justify-between gap-4">
                        <div>
                          <Link
                            to={`/product/${item.productId}`}
                            className="text-sm font-medium text-neutral-950 hover:underline"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-1 text-xs text-neutral-500">
                            {item.color} &bull; {item.size}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-neutral-950">
                          {formatPKR(item.price * item.quantity)}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex items-center border border-neutral-300">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(itemId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 items-center justify-center text-neutral-700 hover:bg-neutral-100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(itemId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 items-center justify-center text-neutral-700 hover:bg-neutral-100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(itemId)}
                          className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-950"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4">
              <div className="border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase">
                  Order Summary
                </h2>

                <dl className="mt-6 space-y-3 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <dt>Subtotal</dt>
                    <dd className="font-medium text-neutral-950">{formatPKR(cartSubtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <dt>Shipping</dt>
                    <dd className="font-medium text-neutral-950">
                      {shippingFee === 0 ? 'Complimentary' : formatPKR(shippingFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold text-neutral-950">
                    <dt>Total</dt>
                    <dd>{formatPKR(cartTotal)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-6 w-full bg-neutral-950 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800"
                >
                  {isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}
                </button>
                <p className="mt-3 text-center text-[11px] text-neutral-500">
                  Cash on Delivery (COD) &bull; Complimentary shipping{' '}
                  {alwaysFreeShipping
                    ? 'on every order'
                    : `from ${formatPKR(storeSettings.freeShippingThreshold)}`}
                  .
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
