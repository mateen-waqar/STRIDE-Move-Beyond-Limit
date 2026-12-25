import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useStorefront } from '../hooks/useStorefront.js';
import { createOrderApi } from '../services/orderService.js';
import { formatPKR, formatShipping, handleImageFallback, pluralize } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import Notice from '../components/ui/Notice.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

const PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Islamabad Capital Territory',
  'Balochistan',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

function TextField({ id, label, onChange, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} onChange={(e) => onChange(e.target.value)} className="field" {...inputProps} />
    </div>
  );
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const {
    cart,
    isCartReady,
    cartError,
    setCartError,
    cartSubtotal,
    shippingFee,
    cartTotal,
    refreshCart,
    refreshStoreSettings,
  } = useStorefront();
  const navigate = useNavigate();

  useEffect(() => {
    refreshStoreSettings();
  }, [refreshStoreSettings]);

  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('Punjab');
  const [postalCode, setPostalCode] = useState('');

  // Sent with every try, so trying again after a lost reply returns the same order, not a second one
  const [checkoutId] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isCartReady) {
    return (
      <div className="shell py-12">
        {cartError ? <Notice>{cartError}</Notice> : <p role="status">Loading your bag…</p>}
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="shell py-12">
        <EmptyState
          title="Your bag is empty"
          text="Add a pair to your bag before you check out."
          to="/shop"
          action="See all shoes"
        />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !province.trim()
    ) {
      setError('Fill in your name, phone, email, address, city and province.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createOrderApi(
        {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          province: province.trim(),
          postalCode: postalCode.trim(),
        },
        cartTotal,
        checkoutId
      );
      await refreshCart();
      setCartError('');
      navigate(`/order-success/${res.order._id}`, { replace: true });
    } catch (err) {
      // Refused, perhaps for a new price or stock, so show the bag as it is now. Without an answer
      // the order may exist and the bag be empty, so leave the page as it is for another try.
      const refused = err.response?.status < 500;
      if (refused) await Promise.all([refreshCart(), refreshStoreSettings()]);
      setError(
        err.response?.data?.message ||
          'We did not hear back from the shop. Press Place order again. You will not get two orders.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="shell py-8 pb-14 lg:py-12 lg:pb-20">
      <PageHeader title="Where should we deliver?" />

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(20rem,1fr)]"
        noValidate
      >
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="checkout-name"
              label="Full name"
              autoComplete="name"
              required
              value={fullName}
              onChange={setFullName}
            />
            <TextField
              id="checkout-phone"
              label="Phone number"
              type="tel"
              autoComplete="tel"
              placeholder="03XX-XXXXXXX"
              required
              value={phone}
              onChange={setPhone}
            />
          </div>
          <TextField
            id="checkout-email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={setEmail}
          />
          <TextField
            id="checkout-address"
            label="Street address"
            autoComplete="street-address"
            placeholder="House, street, sector or block"
            required
            value={address}
            onChange={setAddress}
          />
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField
              id="checkout-city"
              label="City"
              autoComplete="address-level2"
              required
              value={city}
              onChange={setCity}
            />
            <div>
              <label htmlFor="checkout-province" className="label">
                Province
              </label>
              <select
                id="checkout-province"
                autoComplete="address-level1"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="field"
              >
                {PROVINCES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <TextField
              id="checkout-postal"
              label="Postal code (optional)"
              autoComplete="postal-code"
              value={postalCode}
              onChange={setPostalCode}
            />
          </div>

          <div className="flex items-center gap-4 rounded-chip bg-photo px-5 py-4">
            <Banknote className="h-8 w-8 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <p>
              <span className="block text-lg font-semibold">Pay cash on delivery</span>
              Have the exact amount ready when your order arrives.
            </p>
          </div>
        </div>

        <section className="rounded-chip bg-bone lg:sticky lg:top-24">
          <h2 className="border-b border-line px-6 py-4 text-xl font-bold">Your order</h2>
          <div className="p-6">
            <ul className="space-y-4">
              {cart.map((item) => (
                <li key={item._id || item.key} className="flex items-center gap-4">
                  <img
                    {...productImage(item.image, '72px')}
                    alt=""
                    onError={handleImageFallback}
                    className="h-18 w-18 shrink-0 rounded-chip bg-photo object-cover"
                  />
                  <p className="min-w-0 flex-1">
                    <span className="block font-semibold break-words">{item.name}</span>
                    <span className="text-body">
                      {item.size}, {pluralize(item.quantity, 'pair')}
                    </span>
                  </p>
                  <p>{formatPKR(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2.5 border-t border-line pt-5">
              <div className="flex justify-between">
                <dt>Shoes</dt>
                <dd>{formatPKR(cartSubtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{formatShipping(shippingFee)}</dd>
              </div>
            </dl>
            <p className="mt-5 flex items-end justify-between border-t border-line pt-5">
              <span className="text-lg font-semibold">Pay on delivery</span>
              <span className="figure text-[2.75rem]">{formatPKR(cartTotal)}</span>
            </p>
            {(error || cartError) && <Notice className="mt-5">{error || cartError}</Notice>}
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary mt-5 min-h-15 w-full text-lg"
            >
              {submitting ? 'Placing your order…' : 'Place order'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
