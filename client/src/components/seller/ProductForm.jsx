import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { ALL_SIZES } from '../../data/products.js';
import { withPreviousStock } from '../../utils/stock.js';
import Notice from '../ui/Notice.jsx';

const DEFAULT_SIZES = [
  { size: 'UK 7', stock: 10 },
  { size: 'UK 8', stock: 12 },
  { size: 'UK 9', stock: 10 },
  { size: 'UK 10', stock: 6 },
];

const scrollIntoView = (element) => element?.scrollIntoView({ block: 'nearest' });

/** The first usual size not in the list yet, so adding a size never repeats one. */
function nextSize(sizes) {
  const used = sizes.map((s) => s.size.trim().toLowerCase());
  return ALL_SIZES.find((size) => !used.includes(size.toLowerCase())) || '';
}

/**
 * Product fields for adding and editing. `onSubmit(payload)` may return a product: the form then
 * shows that product's stock, which is how a sale made during the edit reaches the seller.
 */
export default function ProductForm({
  initialData = null,
  categories = [],
  onSubmit,
  submitting = false,
  error = '',
  submitLabel = 'Save product',
}) {
  const [name, setName] = useState(initialData?.name || '');
  const [subtitle, setSubtitle] = useState(initialData?.subtitle || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [price, setPrice] = useState(initialData?.price ?? '');
  const [compareAtPrice, setCompareAtPrice] = useState(initialData?.compareAtPrice ?? '');
  const [condition, setCondition] = useState(initialData?.condition ?? 8);
  const [category, setCategory] = useState(
    initialData?.category?._id || initialData?.category || categories[0]?._id || ''
  );
  const [sku, setSku] = useState(initialData?.sku || '');
  const [status, setStatus] = useState(initialData?.status || 'active');
  const [featured, setFeatured] = useState(Boolean(initialData?.featured));

  const [images, setImages] = useState(initialData?.images?.length ? initialData.images : ['']);
  const [colors, setColors] = useState(
    initialData?.colors?.length ? initialData.colors : [{ name: 'Black', hex: '#171717' }]
  );
  const [sizes, setSizes] = useState(
    initialData?.sizes?.length ? initialData.sizes : DEFAULT_SIZES
  );

  // Stock as last loaded, so the server can tell the seller's changes from sales
  const [savedSizes, setSavedSizes] = useState(initialData?.sizes || []);

  const [upper, setUpper] = useState(initialData?.specifications?.upper || '');
  const [midsole, setMidsole] = useState(initialData?.specifications?.midsole || '');
  const [outsole, setOutsole] = useState(initialData?.specifications?.outsole || '');
  const [weight, setWeight] = useState(initialData?.specifications?.weight || '');
  const [drop, setDrop] = useState(initialData?.specifications?.drop || '');

  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanImages = images.map((u) => u.trim()).filter(Boolean);
    const cleanColors = colors
      .map((c) => ({ name: c.name.trim(), hex: c.hex.trim() || '#171717' }))
      .filter((c) => c.name);
    const cleanSizes = sizes
      .map((s) => ({ size: s.size.trim(), stock: Number(s.stock) }))
      .filter((s) => s.size);

    if (!name.trim() || name.trim().length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }
    if (!(Number(price) > 0)) {
      setFormError('Enter a price above 0.');
      return;
    }
    if (compareAtPrice !== '' && !(Number(compareAtPrice) > Number(price))) {
      setFormError(
        'The price when new must be higher than the price. Leave it empty if you are not sure.'
      );
      return;
    }
    if (!(Number(condition) >= 1 && Number(condition) <= 10)) {
      setFormError('Condition must be between 1 and 10.');
      return;
    }
    if (!category) {
      setFormError('Please select a category (create one in Categories first if none exist).');
      return;
    }
    if (!sku.trim()) {
      setFormError('SKU is required.');
      return;
    }
    if (cleanImages.length === 0) {
      setFormError('At least one product image URL is required.');
      return;
    }
    if (cleanSizes.length === 0 || cleanSizes.some((s) => Number.isNaN(s.stock) || s.stock < 0)) {
      setFormError('Provide at least one UK size with non-negative stock.');
      return;
    }

    const latest = await onSubmit({
      name: name.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      price: Number(price),
      compareAtPrice: compareAtPrice !== '' ? Number(compareAtPrice) : null,
      condition: Number(condition),
      category,
      gender: 'Men',
      sku: sku.trim().toUpperCase(),
      status,
      featured,
      images: cleanImages,
      colors: cleanColors,
      sizes: withPreviousStock(cleanSizes, savedSizes),
      openedSizes: savedSizes.map((s) => s.size),
      // The product as it was opened, so a change saved in another tab is not undone
      ...(initialData && { opened: initialData }),
      specifications: { upper, midsole, outsole, weight, drop },
    });
    if (latest) {
      setSizes(latest.sizes);
      setSavedSizes(latest.sizes);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-4 panel p-6">
            <h2 className="panel-title">About the shoe</h2>

            <div>
              <label htmlFor="product-product-name" className="label">
                Name
              </label>
              <input
                id="product-product-name"
                type="text"
                required
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nike Air Max 90"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="product-subtitle" className="label">
                Short line under the name
              </label>
              <input
                id="product-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Everyday sneaker"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="product-description" className="label">
                Description
              </label>
              <textarea
                id="product-description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the shoe and any marks or wear"
                className="field"
              />
            </div>
          </section>

          {/* Images */}
          <section className="space-y-4 panel p-6">
            <div className="flex items-center justify-between">
              <h2 className="panel-title">Photos (web links)</h2>
              <button
                type="button"
                onClick={() => setImages((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-[15px] font-medium text-ink hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add a photo
              </button>
            </div>

            <div className="space-y-3">
              {images.map((url, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="url"
                    aria-label={`Photo ${idx + 1}`}
                    value={url}
                    onChange={(e) =>
                      setImages((prev) => prev.map((u, i) => (i === idx ? e.target.value : u)))
                    }
                    placeholder="https://images.unsplash.com/..."
                    className="field flex-1"
                  />
                  {images.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove photo"
                      className="text-body hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Colors & Sizes */}
          <section className="space-y-6 panel p-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="panel-title">Colours</h2>
                <button
                  type="button"
                  onClick={() => setColors((prev) => [...prev, { name: '', hex: '#171717' }])}
                  className="inline-flex items-center gap-1 text-[15px] font-medium text-ink hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add a colour
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {colors.map((c, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input
                      type="color"
                      aria-label={`Shade of colour ${idx + 1}`}
                      value={c.hex}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, hex: e.target.value } : item
                          )
                        )
                      }
                      className="h-9 w-12 cursor-pointer border border-line bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      aria-label="Colour name"
                      placeholder="Colour name, such as Black"
                      className="field flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setColors((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove colour"
                      className="text-body hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-line pt-6">
              <div className="flex items-center justify-between">
                <h2 className="panel-title">UK sizes and pairs</h2>
                <button
                  type="button"
                  onClick={() => setSizes((prev) => [...prev, { size: nextSize(prev), stock: 0 }])}
                  className="inline-flex items-center gap-1 text-[15px] font-medium text-ink hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add a size
                </button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {sizes.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2 border border-line p-2.5">
                    <input
                      type="text"
                      value={s.size}
                      onChange={(e) =>
                        setSizes((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, size: e.target.value } : item
                          )
                        )
                      }
                      aria-label={`Size ${idx + 1}`}
                      placeholder="UK 8"
                      className="field w-24"
                    />
                    <input
                      type="number"
                      min="0"
                      aria-label={`Pairs in ${s.size}`}
                      value={s.stock}
                      onChange={(e) =>
                        setSizes((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, stock: e.target.value } : item
                          )
                        )
                      }
                      className="field w-24"
                    />
                    <button
                      type="button"
                      onClick={() => setSizes((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove size"
                      className="ml-auto text-body hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Specifications */}
          <section className="space-y-4 panel p-6">
            <h2 className="panel-title">Details (optional)</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={upper}
                onChange={(e) => setUpper(e.target.value)}
                aria-label="Upper"
                placeholder="Upper, such as leather"
                className="field"
              />
              <input
                type="text"
                value={midsole}
                onChange={(e) => setMidsole(e.target.value)}
                aria-label="Midsole"
                placeholder="Midsole, such as foam"
                className="field"
              />
              <input
                type="text"
                value={outsole}
                onChange={(e) => setOutsole(e.target.value)}
                aria-label="Sole"
                placeholder="Sole, such as rubber"
                className="field"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  aria-label="Weight"
                  placeholder="Weight, 300g"
                  className="field"
                />
                <input
                  type="text"
                  value={drop}
                  onChange={(e) => setDrop(e.target.value)}
                  aria-label="Heel drop"
                  placeholder="Heel drop, 8mm"
                  className="field"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <section className="space-y-4 panel p-6">
            <h2 className="panel-title">Price and condition</h2>

            <div>
              <label htmlFor="product-price" className="label">
                Price (PKR)
              </label>
              <input
                id="product-price"
                type="number"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="24500"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="product-condition" className="label">
                Condition (out of 10)
              </label>
              <input
                id="product-condition"
                type="number"
                min="1"
                max="10"
                step="0.5"
                required
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="product-compare-at-price" className="label">
                Price when new (PKR)
              </label>
              <input
                id="product-compare-at-price"
                type="number"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="Optional"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="product-sku" className="label">
                SKU
              </label>
              <input
                id="product-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="STR-APX-001"
                className="field uppercase"
              />
            </div>
          </section>

          <section className="space-y-4 panel p-6">
            <h2 className="panel-title">Where it shows</h2>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="product-category" className="label">
                  Category
                </label>
                <Link to="/seller/categories" className="text-sm text-body underline">
                  Manage
                </Link>
              </div>
              <select
                id="product-category"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="field"
              >
                <option value="">Choose a category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                    {cat.status === 'inactive' && ' (switched off)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="product-status" className="label">
                Status
              </label>
              <select
                id="product-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="field"
              >
                <option value="active">Active (on sale)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-2 text-[15px] font-medium text-ink">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-oxblood"
              />
              Show first in the shop
            </label>
          </section>

          {/* Next to the button, because the top of this long form is out of view when saving */}
          {(formError || error) && (
            <div key={formError || error} ref={scrollIntoView}>
              <Notice>{formError || error}</Notice>
            </div>
          )}
          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            {submitting ? 'Saving…' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
