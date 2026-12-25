import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Minus, Plus } from 'lucide-react';
import { useStorefront } from '../hooks/useStorefront.js';
import { flyToBag } from '../utils/flyToBag.js';
import Notice from './ui/Notice.jsx';

const FEW_LEFT = 3;

/** Colour, size and quantity choices with the add to bag button. */
export default function PurchaseOptions({
  product,
  photoRef,
  showQuantity = false,
  stickyOnMobile = false,
}) {
  const { addToCart, isWishlisted, toggleWishlist } = useStorefront();
  const colors = product.colors || [];
  const sizes = product.sizes || [];
  const inStock = sizes.filter((s) => s.stock > 0);

  const [color, setColor] = useState(colors[0]?.name || 'Default');
  // A pair that comes in one size needs no choice. Otherwise the shopper picks, so nobody
  // ends up with the first size by accident.
  const [size, setSize] = useState(inStock.length === 1 ? inStock[0].size : '');
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const sizesRef = useRef(null);

  useEffect(() => {
    if (status !== 'added') return undefined;
    const timer = setTimeout(() => setStatus('idle'), 4000);
    return () => clearTimeout(timer);
  }, [status]);

  const stock = sizes.find((s) => s.size === size)?.stock ?? 0;
  const soldOut = inStock.length === 0;
  const wishlisted = isWishlisted(product._id);

  const chooseSize = (nextSize) => {
    setSize(nextSize);
    setQuantity(1);
    setMessage('');
    setStatus('idle');
  };

  const handleAdd = async () => {
    if (!size) {
      setMessage('Choose your UK size first.');
      sizesRef.current?.scrollIntoView({ block: 'center' });
      sizesRef.current?.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
      return;
    }
    setMessage('');
    setStatus('adding');
    const result = await addToCart(product, size, color, quantity);
    if (result?.success) flyToBag(photoRef?.current);
    setStatus(result?.success ? 'added' : 'idle');
    if (!result?.success) {
      setMessage(result?.message || 'We could not add this pair to your bag. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {colors.length > 0 && (
        <fieldset>
          <legend className="label">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={color === c.name}
                onClick={() => setColor(c.name)}
                className="option"
              >
                <span
                  className="h-4 w-4 shrink-0 border border-white ring-1 ring-neutral-500"
                  style={{ backgroundColor: c.hex || '#111111' }}
                />
                {c.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset ref={sizesRef}>
        <legend className="label">UK size</legend>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {sizes.map((s) => (
            <button
              key={s.size}
              type="button"
              disabled={s.stock <= 0}
              aria-pressed={size === s.size}
              aria-label={s.stock <= 0 ? `${s.size}, sold out` : s.size}
              onClick={() => chooseSize(s.size)}
              className="option figure min-h-14 text-[1.75rem]"
            >
              {s.size.replace(/^UK\s*/i, '')}
            </button>
          ))}
        </div>
        {size && stock > 0 && stock <= FEW_LEFT && (
          <p className="mt-2.5 text-[15px] font-semibold">
            Only {stock} left in {size}
          </p>
        )}
      </fieldset>

      {showQuantity && !soldOut && (
        <div>
          <p className="label">Quantity</p>
          <QuantityStepper value={quantity} max={size ? stock : 1} onChange={setQuantity} />
        </div>
      )}

      <div
        className={
          stickyOnMobile
            ? 'sticky bottom-0 z-20 -mx-[clamp(1rem,4vw,2.5rem)] border-t border-line bg-white px-[clamp(1rem,4vw,2.5rem)] py-3 lg:static lg:mx-0 lg:border-0 lg:p-0'
            : ''
        }
      >
        {/* Inside the bar that stays on screen on phones, so the bar never covers it */}
        {message && <Notice className="mb-3">{message}</Notice>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut || status === 'adding'}
            className="btn btn-primary min-h-14 flex-1 text-lg"
          >
            {status === 'added' && <Check className="h-5 w-5" aria-hidden="true" />}
            {soldOut
              ? 'Sold out'
              : { idle: 'Add to bag', adding: 'Adding…', added: 'Added to bag' }[status]}
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-pressed={wishlisted}
            aria-label="Save to wishlist"
            className="icon-btn h-14 w-14 border border-ink"
          >
            <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>
        <p role="status" className={status === 'added' ? 'mt-3' : 'sr-only'}>
          {status === 'added' && (
            <Link to="/cart" className="link">
              View bag and check out
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}

export function QuantityStepper({ value, max = Infinity, onChange, label = 'quantity' }) {
  return (
    <div className="inline-flex items-center rounded-chip border border-[#8a8781]">
      <button
        type="button"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label={`Decrease ${label}`}
        className="icon-btn disabled:pointer-events-none disabled:text-neutral-400"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span aria-live="polite" className="figure w-9 text-center text-xl">
        {value}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={`Increase ${label}`}
        className="icon-btn disabled:pointer-events-none disabled:text-neutral-400"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
