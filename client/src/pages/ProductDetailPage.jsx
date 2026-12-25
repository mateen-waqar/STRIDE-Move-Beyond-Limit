import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CONDITION_GUIDE } from '../data/products.js';
import { fetchPublicProductById, fetchPublicProducts } from '../services/productService.js';
import { formatPKR, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import { tiltHandlers } from '../utils/tilt.js';
import { useStorefront } from '../hooks/useStorefront.js';
import ConditionScore from '../components/ConditionScore.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import PurchaseOptions from '../components/PurchaseOptions.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadFailed from '../components/ui/LoadFailed.jsx';

function findGrade(score) {
  return CONDITION_GUIDE.find((row) => score >= Number(row.grade.split('–')[0]));
}

function Gallery({ product, photoRef }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const images = product.images || [];

  return (
    <div className="lg:sticky lg:top-24">
      <div className="tilt" {...tiltHandlers}>
        <div className="tilt-plane aspect-square overflow-hidden rounded-chip bg-photo">
          <img
            key={activeIndex}
            ref={photoRef}
            {...productImage(images[activeIndex], '(min-width: 1024px) 55vw, 100vw')}
            alt={product.name}
            onError={handleImageFallback}
            className="h-full w-full object-cover"
          />
        </div>
      </div>
      {images.length > 1 && (
        <div className="mt-2 grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Photo ${index + 1} of ${images.length}`}
              aria-pressed={activeIndex === index}
              className="aspect-square overflow-hidden rounded-chip bg-photo outline-offset-[-4px] outline-ink aria-pressed:outline-4"
            >
              <img
                {...productImage(image, '20vw')}
                alt=""
                onError={handleImageFallback}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DeliveryNote() {
  const { shippingFee, freeShippingThreshold } = useStorefront().storeSettings;
  const alwaysFree = shippingFee === 0 || freeShippingThreshold === 0;
  return (
    <p className="mt-6 text-body">
      Cash on delivery across Pakistan.{' '}
      {alwaysFree
        ? 'Delivery is free.'
        : `Delivery is ${formatPKR(shippingFee)}, or free from ${formatPKR(freeShippingThreshold)}.`}
    </p>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState({ id: null, product: null, error: '', isMissing: false });
  const [related, setRelated] = useState([]);
  const photoRef = useRef(null);

  useEffect(() => {
    let active = true;

    fetchPublicProductById(id)
      .then((product) => {
        if (!active) return undefined;
        setResult({ id, product, error: '' });
        setRelated([]);
        const categoryId = product.category?._id;
        if (!categoryId) return undefined;
        return fetchPublicProducts({ category: categoryId })
          .then((items) => {
            if (active) setRelated(items.filter((p) => p._id !== product._id).slice(0, 4));
          })
          .catch(() => {});
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          id,
          product: null,
          isMissing: err.response?.status === 404,
          error: err.response?.data?.message,
        });
      });

    return () => {
      active = false;
    };
  }, [id]);

  usePageTitle((result.id === id && result.product?.name) || 'Shoes');

  if (result.id !== id) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="shell grid gap-10 py-8 lg:grid-cols-[1.2fr_1fr] lg:py-12"
      >
        <div className="skeleton aspect-square" />
        <div>
          <div className="skeleton h-10 w-4/5" />
          <div className="skeleton mt-5 h-8 w-2/5" />
          <div className="skeleton mt-10 h-40" />
        </div>
      </div>
    );
  }

  const { product, error, isMissing } = result;
  if (!product && !isMissing) return <LoadFailed>{error}</LoadFailed>;
  if (!product) {
    return (
      <div className="shell py-12">
        <EmptyState
          title="This pair isn't available"
          text="It may have sold, or the link may be old."
          to="/shop"
          action="See all shoes"
        />
      </div>
    );
  }

  const specs = Object.entries(product.specifications || {}).filter(([, value]) =>
    String(value || '').trim()
  );
  const grade = findGrade(product.condition);
  const category = product.category?.name;

  return (
    <>
      <div className="shell pt-5 pb-14 lg:pt-8 lg:pb-20">
        <nav aria-label="Breadcrumb" className="mb-5 text-[15px] text-body">
          <Link to="/shop" className="hover:text-ink hover:underline">
            All shoes
          </Link>
          {category && (
            <>
              <span aria-hidden="true"> / </span>
              <Link to={`/shop?category=${category}`} className="hover:text-ink hover:underline">
                {category}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.2fr_1fr] xl:gap-x-16">
          <div>
            <Gallery key={product._id} product={product} photoRef={photoRef} />
          </div>

          <div className="min-w-0">
            <h1 className="display text-5xl break-words sm:text-[4rem]">{product.name}</h1>
            {product.subtitle && <p className="mt-2 text-lg text-body">{product.subtitle}</p>}

            <p className="figure mt-4 text-[3.25rem]">
              {formatPKR(product.price)}
              {product.compareAtPrice > product.price && (
                <s className="ml-3 text-2xl font-medium text-body">
                  <span className="sr-only">Was </span>
                  {formatPKR(product.compareAtPrice)}
                </s>
              )}
            </p>

            {grade && (
              <div className="my-6 flex items-center gap-4 border-y border-line py-4">
                <ConditionScore value={product.condition} className="px-3 py-2.5 text-4xl" />
                <p>
                  <span className="block font-bold">{grade.title}</span>
                  <span className="text-body">{grade.text}</span>
                </p>
              </div>
            )}

            <PurchaseOptions
              key={product._id}
              product={product}
              photoRef={photoRef}
              showQuantity
              stickyOnMobile
            />
            <DeliveryNote />

            <section className="mt-8 border-t border-line pt-6">
              <h2 className="text-xl font-bold">About this pair</h2>
              <p className="mt-2 max-w-[62ch] leading-relaxed whitespace-pre-line text-body">
                {product.description}
              </p>
              {specs.length > 0 && (
                <dl className="mt-5">
                  {specs.map(([name, value]) => (
                    <div
                      key={name}
                      className="grid grid-cols-[7rem_1fr] gap-4 border-t border-line py-2.5"
                    >
                      <dt className="text-body capitalize">{name}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-line">
          <div className="shell py-14 lg:py-20">
            <h2 className="display mb-8 text-[2.75rem] sm:text-6xl">
              More {category?.toLowerCase()}
            </h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}
