import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, RefreshCw } from 'lucide-react';
import { COLLECTIONS, HERO_MEDIA } from '../data/products.js';
import { fetchPublicProducts } from '../services/productService.js';
import { subscribeToNewsletter } from '../services/storeService.js';
import ProductCard from '../components/ProductCard.jsx';
import QuickViewModal from '../components/QuickViewModal.jsx';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublicProducts({ sort: 'newest' })
      .then((items) => {
        if (active) {
          setProducts(items);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load footwear catalog from the server.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);
  const bestSellers = (featuredProducts.length > 0 ? featuredProducts : products).slice(0, 4);
  const newArrivals = products.slice(0, 4);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribeError('');
    setSubscribing(true);
    try {
      await subscribeToNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setSubscribeError(
        err.response?.data?.message || 'Unable to save your sign-up. Please try again.'
      );
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-neutral-950 text-white">
        <img
          src={HERO_MEDIA.heroImage}
          alt="STRIDE men's footwear"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-neutral-950/30" />

        <div className="relative mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.28em] text-neutral-300 uppercase">
            STRIDE &bull; Exclusive Men&rsquo;s Footwear
          </p>
          <h1 className="mt-4 max-w-3xl text-5xl font-bold tracking-tight text-white sm:text-7xl">
            MOVE BEYOND LIMITS.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            Precision-engineered men&rsquo;s sneakers, structured boots, and high-rebound joggers
            built for relentless daily motion.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 bg-white px-7 py-3.5 text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase transition-colors hover:bg-neutral-200"
            >
              Shop Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/new-arrivals"
              className="inline-flex items-center border border-white/50 px-7 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:border-white hover:bg-white/10"
            >
              Explore Collection
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Collections */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
              Curated Lines
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
              Featured Collections
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs font-medium tracking-[0.14em] text-neutral-950 uppercase hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {COLLECTIONS.map((col) => (
            <Link
              key={col.id}
              to={`/shop?category=${encodeURIComponent(col.filterCategory)}`}
              className="group relative aspect-[4/5] overflow-hidden bg-neutral-100"
            >
              <img
                src={col.image}
                alt={col.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <h3 className="text-lg font-semibold tracking-tight">{col.name}</h3>
                <p className="mt-1 text-xs text-neutral-200">{col.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Best-Selling / Featured Shoes */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
              Most Requested
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
              Featured Footwear
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs font-medium tracking-[0.14em] text-neutral-950 uppercase hover:underline"
          >
            Shop All
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[4/5] animate-pulse bg-neutral-100" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-red-200 bg-red-50 px-6 py-5 text-xs text-red-700">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={retryLoad}
              className="inline-flex items-center gap-1.5 border border-red-300 bg-white px-3 py-1.5 font-medium text-red-800 hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : bestSellers.length === 0 ? (
          <div className="mt-8 border border-neutral-200 bg-neutral-50 px-6 py-12 text-center text-xs text-neutral-500">
            No active footwear products published yet. Add products from the Seller Console to
            display them here.
          </div>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* Promotional Banner */}
      <section className="my-16 bg-neutral-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center md:grid-cols-2">
          <div className="px-6 py-16 sm:px-12 lg:px-16">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-neutral-400 uppercase">
              Limited Release
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Apex Carbon Series. Built for Race Pace.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-300">
              Dual-density nitrogen cushioning paired with a full-length carbon plate for
              propulsive transitions from kilometer one to the finish line.
            </p>
            <Link
              to="/shop"
              className="mt-8 inline-flex items-center gap-2 border border-white px-6 py-3 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-white hover:text-neutral-950"
            >
              Explore Footwear
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-900 md:aspect-auto md:h-full">
            <img
              src={HERO_MEDIA.promoImage}
              alt="STRIDE Apex Carbon"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
              Just Landed
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/new-arrivals"
            className="text-xs font-medium tracking-[0.14em] text-neutral-950 uppercase hover:underline"
          >
            View All New
          </Link>
        </div>

        {!loading && !error && newArrivals.length > 0 && (
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* Brand Story */}
      <section className="border-t border-neutral-200 bg-neutral-50 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="aspect-[4/3] overflow-hidden bg-neutral-200">
            <img
              src={HERO_MEDIA.storyImage}
              alt="STRIDE Footwear Design Studio"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
              Our Philosophy
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
              Stripped Back to Pure Motion.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600">
              STRIDE was founded as an exclusively men&rsquo;s footwear house built on a singular
              principle: remove every unnecessary ounce and visual distraction until only
              performance and form remain. Across Sneakers, Boots, and Joggers, every pair is
              engineered for durability, balance, and all-day comfort.
            </p>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="border-t border-neutral-200 bg-white py-20">
        <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
            STRIDE Dispatch
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            First Access to Drops
          </h2>
          <p className="mt-3 text-sm text-neutral-600">
            Receive early notifications for limited colorways, restocks, and seasonal releases.
          </p>

          {subscribed ? (
            <div className="mt-6 inline-flex items-center gap-2 border border-neutral-950 bg-neutral-50 px-5 py-3 text-xs font-medium text-neutral-950">
              <Check className="h-4 w-4" />
              You&rsquo;re on the list for upcoming STRIDE releases.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address"
                className="flex-1 border border-neutral-300 px-4 py-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="bg-neutral-950 px-6 py-3 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800 disabled:opacity-50"
              >
                {subscribing ? 'Saving...' : 'Subscribe'}
              </button>
            </form>
          )}
          {subscribeError && (
            <p role="alert" className="mt-3 text-xs text-red-700">
              {subscribeError}
            </p>
          )}
        </div>
      </section>

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}
