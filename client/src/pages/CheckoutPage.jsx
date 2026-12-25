import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Banknote, ShoppingBag } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useStorefront } from '../hooks/useStorefront.js';
import { createOrderApi } from '../services/orderService.js';
import { formatPKR } from '../utils/formatters.js';

const PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Islamabad Capital Territory',
  'Balochistan',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

export default function CheckoutPage() {
  const { user } = useAuth();
  const {
    cart,
    isCartReady,
    cartError,
    cartSubtotal,
    shippingFee,
    cartTotal,
    refreshCart,
    refreshStoreSettings,
  } = useStorefront();
    useStorefront();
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

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isCartReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white px-4">
        <p className="text-center text-xs font-medium text-neutral-500">
          {cartError || 'Loading your bag...'}
        </p>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-white py-20">
        <div className="mx-auto max-w-lg px-4 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-neutral-400" />
          <h1 className="mt-4 text-2xl font-semibold text-neutral-950">Your bag is empty</h1>
          <p className="mt-2 text-xs text-neutral-500">
            Add footwear to your shopping bag before proceeding to checkout.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase"
          >
            Browse Footwear
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim() || !phone.trim() || !address.trim() || !city.trim() || !province.trim()) {
      setError('Please complete all required shipping fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createOrderApi({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        province: province.trim(),
        postalCode: postalCode.trim(),
      });
      await refreshCart();
      navigate(`/order-success/${res.order._id}`, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to place your order. Please verify stock and details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
            STRIDE Checkout
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
            Shipping &amp; Delivery
          </h1>
        </div>

        {(error || cartError) && (
          <div className="mt-6 flex items-center gap-2 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error || cartError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-10 grid gap-12 lg:grid-cols-12" noValidate>
          {/* Shipping Form */}
          <div className="space-y-8 lg:col-span-7">
            <section className="space-y-4">
              <h2 className="text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase">
                Contact &amp; Delivery Address
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-neutral-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Street, Sector / Block"
                  className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore"
                    className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700">Province *</label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                  >
                    {PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700">
                    Postal Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="54000"
                    className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="border-t border-neutral-200 pt-8">
              <h2 className="text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase">
                Payment Method
              </h2>
              <div className="mt-4 flex items-center gap-4 border border-neutral-950 bg-neutral-50 p-4">
                <Banknote className="h-5 w-5 text-neutral-900" />
                <div>
                  <p className="text-sm font-semibold text-neutral-950">Cash on Delivery (COD)</p>
                  <p className="text-xs text-neutral-600">
                    Pay in cash upon doorstep delivery. Nationwide dispatch across Pakistan.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-5">
            <div className="border border-neutral-200 bg-neutral-50 p-6 sm:p-8">
              <h2 className="text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase">
                Order Summary
              </h2>

              <div className="mt-6 divide-y divide-neutral-200">
                {cart.map((item) => (
                  <div key={item._id || item.key} className="flex gap-4 py-4 first:pt-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-14 bg-neutral-200 object-cover"
                    />
                    <div className="flex flex-1 justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-neutral-950">{item.name}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          {item.color} &bull; {item.size} &bull; Qty {item.quantity}
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-neutral-950">
                        {formatPKR(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <dl className="mt-6 space-y-3 border-t border-neutral-200 pt-4 text-sm">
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
                  <dt>Grand Total (COD)</dt>
                  <dd>{formatPKR(cartTotal)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 bg-neutral-950 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800 disabled:opacity-50"
              >
                {submitting ? 'Placing Order...' : 'Place COD Order'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
