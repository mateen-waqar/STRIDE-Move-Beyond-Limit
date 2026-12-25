import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ALL_SIZES,
  CONDITION_GUIDE,
  HERO_POSTER,
  HERO_VIDEO,
  MENS_CATEGORIES,
} from '../data/products.js';
import { subscribeToNewsletter } from '../services/storeService.js';
import { useProducts } from '../hooks/useProducts.js';
import { useStorefront } from '../hooks/useStorefront.js';
import { formatPKR, handleImageFallback, pluralize } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import HeroVideo from '../components/HeroVideo.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Notice from '../components/ui/Notice.jsx';

const NEW_COUNT = 8;
const BUDGET_LIMIT = 4000;

function Hero({ products }) {
  const lowestPrice = products.length > 0 ? Math.min(...products.map((p) => p.price)) : null;

  return (
    <section className="grid border-b-2 border-ink lg:min-h-[38rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative h-[52vw] max-h-80 bg-photo lg:order-2 lg:h-auto lg:max-h-none">
        <HeroVideo src={HERO_VIDEO} poster={HERO_POSTER} />
      </div>

      <div className="flex flex-col justify-center bg-tag px-[clamp(1rem,4vw,2.5rem)] py-8 sm:py-12 lg:py-14 2xl:pl-[max(2.5rem,calc((100vw-84rem)/2+2.5rem))]">
        <h1 className="display text-[clamp(2.1rem,9.2vw,3.25rem)] lg:text-[clamp(2.75rem,4.3vw,4.25rem)]">
          Thrift shoes {lowestPrice ? `from ${formatPKR(lowestPrice)}` : 'worth a second run'}
        </h1>
        <p className="mt-4 max-w-[44ch] text-lg leading-snug">
          Pre-loved men&rsquo;s sneakers, boots and joggers. Every pair is graded out of 10, and you
          pay cash at your door.
        </p>

        <div className="mt-7 border-2 border-ink bg-white lg:mt-9">
          <p className="border-b-2 border-ink px-4 py-2.5 font-semibold">Pick your UK size</p>
          <ul className="grid grid-cols-7">
            {ALL_SIZES.map((size) => (
              <li key={size} className="border-ink not-last:border-r">
                <Link
                  to={`/shop?size=${encodeURIComponent(size)}`}
                  aria-label={`Shop ${size}`}
                  className="figure flex h-16 items-center justify-center text-[1.75rem] transition-colors hover:bg-ink hover:text-white sm:h-20 sm:text-4xl"
                >
                  {size.replace('UK ', '')}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6">
          <Link to="/shop" className="link decoration-ink">
            See all shoes
          </Link>
        </p>
      </div>
    </section>
  );
}

function SectionHeader({ title, to, linkText }) {
  return (
    <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 sm:mb-9">
      <h2 className="display text-[1.75rem] sm:text-4xl">{title}</h2>
      {to && (
        <Link to={to} className="link">
          {linkText}
        </Link>
      )}
    </div>
  );
}

/** One tile per category, using that category's newest photo so it always shows real stock. */
function Categories({ products }) {
  const tiles = MENS_CATEGORIES.map((name) => {
    const items = products.filter((p) => p.category?.name === name);
    return { name, count: items.length, image: items.at(-1)?.images?.[0] };
  }).filter((tile) => tile.count > 0);
  if (tiles.length === 0) return null;

  return (
    <section aria-label="Shop by type" className="grid border-y-2 border-ink sm:grid-cols-3">
      {tiles.map((tile) => (
        <Link
          key={tile.name}
          to={`/shop?category=${tile.name}`}
          className="group grid grid-cols-[42%_1fr] border-ink not-last:border-b-2 sm:grid-cols-1 sm:not-last:border-r-2 sm:not-last:border-b-0"
        >
          <div className="aspect-square overflow-hidden bg-photo sm:aspect-[4/3]">
            <img
              {...productImage(tile.image, '(min-width: 640px) 33vw, 42vw')}
              alt=""
              loading="lazy"
              onError={handleImageFallback}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-col justify-center px-5 py-5 transition-colors group-hover:bg-tag sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 className="display text-2xl lg:text-3xl">{tile.name}</h2>
            <p className="mt-1 text-[15px] whitespace-nowrap sm:mt-0">
              {pluralize(tile.count, 'style')}
            </p>
          </div>
        </Link>
      ))}
    </section>
  );
}

function ConditionGuide() {
  return (
    <section className="bg-ink text-white">
      <div className="shell grid gap-x-16 gap-y-10 py-16 lg:grid-cols-[1fr_1.4fr] lg:py-24">
        <div>
          <h2 className="display text-[1.75rem] text-white sm:text-4xl">What the score means</h2>
          <p className="mt-4 max-w-[42ch] text-neutral-300">
            Thrift shoes have been worn before. The yellow score on each pair tells you how much, so
            you know what will arrive.
          </p>
        </div>
        <dl>
          {CONDITION_GUIDE.map((row) => (
            <div
              key={row.grade}
              className="grid grid-cols-[5.5rem_1fr] items-center gap-x-5 border-t border-neutral-600 py-4 last:border-b sm:grid-cols-[7.5rem_1fr]"
            >
              <dt className="figure text-4xl text-tag sm:text-5xl">{row.grade}</dt>
              <dd>
                <p className="text-lg font-semibold">{row.title}</p>
                <p className="text-neutral-300">{row.text}</p>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { shippingFee, freeShippingThreshold } = useStorefront().storeSettings;
  const alwaysFree = shippingFee === 0 || freeShippingThreshold === 0;
  const steps = [
    {
      title: 'Choose your pair',
      text: 'Check the photos, the condition score and your UK size, then add it to your bag.',
    },
    {
      title: 'Give us your address',
      text: alwaysFree
        ? 'Delivery is free on every order.'
        : `Delivery is ${formatPKR(shippingFee)}, or free from ${formatPKR(freeShippingThreshold)}.`,
    },
    {
      title: 'Pay when it arrives',
      text: 'Cash on delivery. You can cancel any time before the order is being packed.',
    },
  ];

  return (
    <section className="shell py-16 lg:py-24">
      <SectionHeader title="How ordering works" />
      <ol className="grid gap-x-10 gap-y-8 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="border-t-2 border-ink pt-4">
            <span className="figure text-5xl" aria-hidden="true">
              {index + 1}
            </span>
            <h3 className="mt-3 text-xl font-bold">{step.title}</h3>
            <p className="mt-1.5 max-w-[38ch] text-body">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setSaving(true);
    try {
      await subscribeToNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.message || 'We could not save your email. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-tag">
      <div className="shell grid items-center gap-x-16 gap-y-7 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <h2 className="display text-[1.75rem] sm:text-4xl">Hear about new pairs first</h2>
          <p className="mt-3 max-w-[44ch] text-lg leading-snug">
            Good thrift sells fast. Leave your email to hear when new shoes arrive.
          </p>
        </div>
        <div>
          {subscribed ? (
            <p role="status" className="border-2 border-ink bg-white px-5 py-4 text-lg font-semibold">
              You&rsquo;re on the list.
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor="newsletter-email" className="label">
                Email address
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="newsletter-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field border-2 border-ink"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary shrink-0 hover:not-disabled:bg-white"
                >
                  {saving ? 'Saving…' : 'Sign up'}
                </button>
              </div>
            </form>
          )}
          {error && <Notice className="mt-3">{error}</Notice>}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { products, loading, error, retry } = useProducts({ sort: 'newest' });
  const budget = products
    .filter((p) => p.price < BUDGET_LIMIT)
    .sort((a, b) => a.price - b.price)
    .slice(0, 4);

  return (
    <>
      <Hero products={products} />

      <section className="shell py-14 lg:py-20">
        <SectionHeader title="Just in" to="/new-arrivals" linkText="See everything new" />
        <ProductGrid
          products={products.slice(0, NEW_COUNT)}
          loading={loading}
          error={error}
          onRetry={retry}
          empty={
            <EmptyState
              title="New pairs are on the way"
              text="There is nothing in the shop right now. Leave your email below to hear when shoes arrive."
            />
          }
        />
      </section>

      <Categories products={products} />

      {budget.length > 0 && (
        <section className="shell py-14 lg:py-20">
          <SectionHeader
            title={`Under ${formatPKR(BUDGET_LIMIT)}`}
            to="/shop?price=under-4k&sort=price-asc"
            linkText="See all in this price range"
          />
          <ProductGrid products={budget} />
        </section>
      )}

      <ConditionGuide />
      <HowItWorks />
      <Newsletter />
    </>
  );
}
