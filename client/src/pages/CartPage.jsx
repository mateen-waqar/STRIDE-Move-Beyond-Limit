import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPKR, formatShipping, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import { useAuth } from '../hooks/useAuth.js';
import { useStorefront } from '../hooks/useStorefront.js';
import { pairsInBag } from '../utils/stock.js';
import { QuantityStepper } from '../components/PurchaseOptions.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadFailed from '../components/ui/LoadFailed.jsx';
import Notice from '../components/ui/Notice.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

/** Why this pair cannot be ordered as it is in the bag, or an empty string. */
function findProblem(item, cart) {
  const stock = item.availableStock ?? Infinity;
  if (stock <= 0) return `Sold out in ${item.size}. Remove it to check out.`;
  if (pairsInBag(cart, item.productId, item.size) > stock) {
    return `Only ${stock} left in ${item.size}. Lower the quantity to check out.`;
  }
  return '';
}

function CartItem({ item, max, problem, onQuantity, onRemove }) {
  const productPath = `/product/${item.productId}`;
  return (
    <li className="flex gap-4 border-b border-line py-6 first:pt-0 sm:gap-6">
      <Link to={productPath} className="shrink-0">
        <img
          {...productImage(item.image, '10rem')}
          alt=""
          onError={handleImageFallback}
          className="h-24 w-24 rounded-chip bg-photo object-cover sm:h-40 sm:w-40"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-col justify-between gap-x-4 gap-y-1 sm:flex-row">
          <div className="min-w-0">
            <Link to={productPath} className="text-lg font-semibold break-words hover:underline">
              {item.name}
            </Link>
            <p className="text-body">
              {item.size}, {item.color}
            </p>
          </div>
          <p className="figure text-[1.75rem] sm:text-3xl">
            {formatPKR(item.price * item.quantity)}
          </p>
        </div>
        {problem && <p className="mt-2 font-semibold text-oxblood">{problem}</p>}
        <div className="mt-auto flex items-center justify-between gap-4 pt-4">
          {item.availableStock !== 0 && (
            <QuantityStepper
              value={item.quantity}
              max={max}
              onChange={onQuantity}
              label={`quantity of ${item.name}`}
            />
          )}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${item.name}`}
            className="link min-h-11 px-1"
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { isAuthenticated, isSeller, unreachable } = useAuth();
  const {
    cart,
    isCartReady,
    refreshCart,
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
  const leftForFreeDelivery = storeSettings.freeShippingThreshold - cartSubtotal;

  useEffect(() => {
    refreshStoreSettings();
  }, [refreshStoreSettings]);

  // Prices and stock may have changed since the bag was last open
  useEffect(() => {
    if (isCartReady) refreshCart();
  }, [isCartReady, refreshCart]);

  if (!isCartReady) {
    return (
      <div className="shell py-12">
        {cartError ? <Notice>{cartError}</Notice> : <p role="status">Loading your bag…</p>}
      </div>
    );
  }
  if (cart.length === 0 && unreachable) return <LoadFailed />;

  const hasProblem = cart.some((item) => findProblem(item, cart));

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="shell py-8 pb-14 lg:py-12 lg:pb-20">
      <PageHeader title="Your bag">
        {cart.length > 0 && (
          <button type="button" onClick={clearCart} className="link min-h-11">
            Empty bag
          </button>
        )}
      </PageHeader>

      {cartError && <Notice className="mt-6">{cartError}</Notice>}

      {cart.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Your bag is empty"
            text="Pick a pair in your size and it will wait for you here."
            to="/shop"
            action="See all shoes"
          />
        </div>
      ) : (
        <div className="mt-8 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,1fr)]">
          <ul>
            {cart.map((item) => {
              const itemId = item._id || item.key;
              return (
                <CartItem
                  key={itemId}
                  item={item}
                  max={
                    (item.availableStock ?? Infinity) -
                    pairsInBag(cart, item.productId, item.size) +
                    item.quantity
                  }
                  problem={findProblem(item, cart)}
                  onQuantity={(quantity) => updateCartQuantity(itemId, quantity)}
                  onRemove={() => removeFromCart(itemId)}
                />
              );
            })}
          </ul>

          <section className="rounded-chip bg-bone lg:sticky lg:top-24">
            <h2 className="border-b border-line px-6 py-4 text-xl font-bold">Order total</h2>
            <div className="p-6">
              <dl className="space-y-2.5">
                <div className="flex justify-between">
                  <dt>Shoes</dt>
                  <dd>{formatPKR(cartSubtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd>{formatShipping(shippingFee)}</dd>
                </div>
              </dl>
              {shippingFee > 0 && leftForFreeDelivery > 0 && (
                <p className="mt-4 rounded-chip bg-white px-3.5 py-3 font-semibold">
                  Add {formatPKR(leftForFreeDelivery)} more for free delivery.
                </p>
              )}
              <p className="mt-5 flex items-end justify-between border-t border-line pt-5">
                <span className="text-lg font-semibold">Total</span>
                <span className="figure text-[2.75rem]">{formatPKR(cartTotal)}</span>
              </p>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={hasProblem || isSeller}
                className="btn btn-primary mt-5 min-h-15 w-full text-lg"
              >
                {isAuthenticated ? 'Check out' : 'Sign in to check out'}
              </button>
              <p className="mt-4 text-center text-body">
                {isSeller
                  ? 'You are signed in as the seller. Sign out and use a customer account to order.'
                  : 'You pay cash when your shoes arrive.'}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
