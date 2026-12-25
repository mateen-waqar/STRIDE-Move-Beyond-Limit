import { useRef, useState } from 'react';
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
import {
  describeSizes,
  formatPKR,
  handleImageFallback,
  isInStock,
  pluralize,
} from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import HeroVideo from '../components/HeroVideo.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import ShoeScene from '../components/ShoeScene.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Notice from '../components/ui/Notice.jsx';

const NEW_COUNT = 8;
const BUDGET_LIMIT = 4000;

/** Styles in stock and the lowest price for each type, in the order the hero shows them. */
function summarizeTypes(products) {
  return MENS_CATEGORIES.map((name) => {
    const prices = products.filter((p) => p.category?.name === name).map((p) => p.price);
    return { name, count: prices.length, lowestPrice: Math.min(...prices) };
  });
}

function placeInRoll(index, active, total) {
  if (index === active) return 'here';
  return (index + 1) % total === active ? 'above' : 'below';
}

function Hero({ types }) {
  const [active, setActive] = useState(0);
  const [size, setSize] = useState('');
  const scene = useRef(null);
  const { name } = types[active];
  const shopLink = `/shop?${new URLSearchParams({ category: name, ...(size && { size }) })}`;

  const showType = (index) => {
    setActive(index);
    scene.current?.show(index);
  };
  const pickSize = (next) => {
    const value = next === size ? '' : next;
    setSize(value);
    scene.current?.setSize(Number(value.replace('UK ', '')));
  };

  const lines = types.map((type) => {
    const label = type.name.toLowerCase();
    return type.count > 0
      ? [`${label} from`, formatPKR(type.lowestPrice)]
      : [label, 'worth keeping'];
  });

  return (
    <section className="relative flex flex-col overflow-hidden bg-ink text-white hero-wide:h-[clamp(43.75rem,54vw,51.25rem)]">
      <div className="pointer-events-none relative z-10 px-[clamp(1rem,4vw,3.5rem)] pt-[clamp(1.75rem,4vw,3.75rem)]">
        <h1 className="display text-[min(15.6vw,6rem)] leading-[0.88] hero-wide:text-[clamp(3rem,8.2vw,8rem)]">
          <span className="sr-only">Thrift sneakers, boots and joggers for men</span>
          <span aria-hidden="true">
            Thrift
            {[0, 1].map((line) => (
              <span key={line} className="roll">
                {lines.map((text, index) => (
                  <span
                    key={types[index].name}
                    data-place={placeInRoll(index, active, types.length)}
                  >
                    {text[line]}
                  </span>
                ))}
              </span>
            ))}
          </span>
        </h1>
        <p className="mt-6 max-w-[31ch] text-lg leading-snug text-[#d9d5cf] sm:text-xl">
          Pre-loved men&rsquo;s sneakers, boots and joggers, graded out of 10. Pay cash at your
          door.
        </p>
      </div>

      <ShoeScene
        kind="hero"
        still="/stills/hero.webp"
        sceneRef={scene}
        onChange={setActive}
        className="relative h-[clamp(21rem,70vw,38rem)] hero-wide:absolute hero-wide:inset-x-0 hero-wide:top-0 hero-wide:bottom-24 hero-wide:h-auto"
      />

      <div
        role="group"
        aria-label="Shoe on show"
        className="z-10 flex justify-center gap-7 pb-4 hero-wide:mt-auto hero-wide:justify-start hero-wide:px-[clamp(1rem,4vw,3.5rem)] hero-wide:pb-6"
      >
        {types.map((type, index) => (
          <button
            key={type.name}
            type="button"
            onClick={() => showType(index)}
            aria-pressed={index === active}
            className="min-h-12 border-b-3 border-transparent text-lg font-semibold text-[#b3aea7] transition-colors hover:text-white aria-pressed:border-white aria-pressed:text-white"
          >
            {type.name}
          </button>
        ))}
      </div>

      <div className="z-10 border-t border-[#4a4a4b] bg-ink hero-wide:flex hero-wide:h-24">
        <p
          id="hero-size-label"
          className="pt-4 pb-2.5 text-center font-semibold hero-wide:flex hero-wide:items-center hero-wide:border-r hero-wide:border-[#4a4a4b] hero-wide:py-0 hero-wide:pr-7 hero-wide:pl-[clamp(1rem,4vw,3.5rem)] hero-wide:text-lg"
        >
          UK size
        </p>
        <div
          role="group"
          aria-labelledby="hero-size-label"
          className="grid flex-1 grid-cols-7 border-t border-[#4a4a4b] hero-wide:border-t-0"
        >
          {ALL_SIZES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => pickSize(option)}
              aria-pressed={option === size}
              aria-label={option}
              className="figure h-16 border-[#4a4a4b] text-3xl transition-colors not-last:border-r hover:bg-[#2b2c2e] focus-visible:-outline-offset-4 focus-visible:outline-white aria-pressed:bg-white aria-pressed:text-ink hero-wide:h-auto hero-wide:text-[2.5rem]"
            >
              {option.replace('UK ', '')}
            </button>
          ))}
        </div>
        <Link
          to={shopLink}
          className="flex h-16 items-center justify-center bg-oxblood text-[1.3125rem] font-semibold transition-colors hover:bg-oxblood-light focus-visible:-outline-offset-4 focus-visible:outline-white hero-wide:h-auto hero-wide:w-[clamp(15.5rem,25vw,22.5rem)]"
        >
          Shop {name.toLowerCase()}
          {size && ` in ${size}`}
        </Link>
      </div>
    </section>
  );
}

function SectionHeader({ title, to, linkText }) {
  return (
    <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 sm:mb-9">
      <h2 className="display text-[2.75rem] sm:text-6xl lg:text-7xl">{title}</h2>
      {to && (
        <Link to={to} className="link">
          {linkText}
        </Link>
      )}
    </div>
  );
}

/** The three types in 3D, with the shop's video underneath. */
function ShopByType({ types }) {
  const scene = useRef(null);
  return (
    <section aria-label="Shop by type" className="bg-photo pt-12 pb-14 lg:pt-20 lg:pb-24">
      <div className="shell">
        <h2 className="display text-[2.75rem] sm:text-6xl lg:text-7xl">What are you after?</h2>
      </div>
      <ShoeScene
        kind="line"
        still="/stills/line.webp"
        sceneRef={scene}
        className="relative h-[clamp(9.5rem,31vw,28rem)]"
      />
      <div className="grid grid-cols-3 px-1 lg:px-4">
        {types.map((type, index) => (
          <Link
            key={type.name}
            to={`/shop?category=${type.name}`}
            onMouseEnter={() => scene.current?.point(index)}
            onMouseLeave={() => scene.current?.point(-1)}
            onFocus={() => scene.current?.point(index)}
            onBlur={() => scene.current?.point(-1)}
            className="px-1 pt-3 pb-5 text-center"
          >
            <span className="display block text-[clamp(1.375rem,3vw,2.75rem)]">{type.name}</span>
            <span className="mt-1.5 block text-body">{pluralize(type.count, 'style')}</span>
          </Link>
        ))}
      </div>
      <div className="shell mt-6 lg:mt-10">
        <div className="rise relative aspect-[16/10] overflow-hidden rounded-chip bg-ink sm:aspect-[21/9]">
          <HeroVideo src={HERO_VIDEO} poster={HERO_POSTER} />
        </div>
      </div>
    </section>
  );
}

/** The cheapest pairs as short rows, so the price reads first. */
function Budget({ products }) {
  return (
    <section className="shell py-14 lg:py-20">
      <SectionHeader
        title={`Under ${formatPKR(BUDGET_LIMIT)}`}
        to="/shop?price=under-4k&sort=price-asc"
        linkText="See all in this price range"
      />
      <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => (
          <li key={product._id} className="border-t border-ink pt-4">
            <Link to={`/product/${product._id}`} className="group flex items-center gap-4">
              <img
                {...productImage(product.images?.[0], '128px')}
                alt=""
                loading="lazy"
                onError={handleImageFallback}
                className="h-28 w-28 shrink-0 rounded-chip bg-photo object-cover sm:h-32 sm:w-32"
              />
              <span className="min-w-0">
                <span className="figure block text-[2.5rem]">{formatPKR(product.price)}</span>
                <span className="mt-2 block font-semibold break-words group-hover:underline">
                  {product.name}
                </span>
                <span className="mt-0.5 block text-[15px] text-body">
                  {describeSizes(product.sizes)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SHOE_VIEWS = [
  { id: 'side', label: 'Side' },
  { id: 'toe', label: 'Toe' },
  { id: 'heel', label: 'Heel' },
  { id: 'sole', label: 'Sole' },
];

function ConditionGuide() {
  const [view, setView] = useState('side');
  const scene = useRef(null);
  const showView = (id) => {
    setView(id);
    scene.current?.show(id);
  };

  return (
    <section className="bg-ink text-white">
      <div className="shell grid items-center gap-x-16 gap-y-10 py-14 lg:grid-cols-[1fr_1.35fr] lg:py-24">
        <div>
          <h2 className="display text-[2.75rem] sm:text-6xl lg:text-7xl">What the score means</h2>
          <p className="mt-4 max-w-[40ch] text-lg text-neutral-300">
            Thrift shoes have been worn before. The score on each pair tells you how much, so you
            know what will arrive.
          </p>
          <dl className="mt-7">
            {CONDITION_GUIDE.map((row) => (
              <div
                key={row.grade}
                className="flex items-center gap-6 border-t border-neutral-600 py-3 last:border-b"
              >
                <dt className="figure w-20 shrink-0 text-[2.5rem] sm:w-24">{row.grade}</dt>
                <dd>
                  <p className="text-lg font-semibold">{row.title}</p>
                  <p className="text-neutral-300">{row.text}</p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <ShoeScene
            kind="inspect"
            still="/stills/inspect.webp"
            sceneRef={scene}
            onChange={setView}
            className="relative h-[clamp(18.75rem,38vw,33.75rem)]"
          />
          <div role="group" aria-label="Turn the shoe" className="flex justify-center gap-1.5">
            {SHOE_VIEWS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => showView(id)}
                aria-pressed={view === id}
                className="min-h-12 rounded-chip border border-neutral-500 px-5 font-semibold transition-colors hover:border-white focus-visible:outline-white aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink"
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-3.5 text-center text-neutral-300">Drag the shoe to turn it.</p>
        </div>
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
          <li key={step.title} className="border-t border-ink pt-4">
            <span className="figure text-6xl" aria-hidden="true">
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
    <section className="bg-oxblood text-white">
      <div className="shell grid items-center gap-x-16 gap-y-7 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <h2 className="display text-[2.75rem] sm:text-6xl lg:text-7xl">
            Hear about new pairs first
          </h2>
          <p className="mt-3 max-w-[44ch] text-lg leading-snug">
            Good thrift sells fast. Leave your email to hear when new shoes arrive.
          </p>
        </div>
        <div>
          {subscribed ? (
            <p
              role="status"
              className="rounded-chip bg-white px-5 py-4 text-lg font-semibold text-ink"
            >
              You&rsquo;re on the list.
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor="newsletter-email" className="mb-2 block font-semibold">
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
                  className="field border-transparent"
                />
                <button type="submit" disabled={saving} className="btn btn-dark shrink-0">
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
  const inStock = products.filter(isInStock);
  const types = summarizeTypes(inStock);
  const budget = inStock
    .filter((p) => p.price < BUDGET_LIMIT)
    .sort((a, b) => a.price - b.price)
    .slice(0, 3);

  return (
    <>
      <Hero types={types} />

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

      <ShopByType types={types} />

      {budget.length > 0 && <Budget products={budget} />}

      <ConditionGuide />
      <HowItWorks />
      <Newsletter />
    </>
  );
}
