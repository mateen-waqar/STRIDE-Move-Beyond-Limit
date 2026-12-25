import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';

const DEFAULT_SIZES = [
  { size: 'UK 7', stock: 10 },
  { size: 'UK 8', stock: 12 },
  { size: 'UK 9', stock: 10 },
  { size: 'UK 10', stock: 6 },
];

export default function ProductForm({
  initialData = null,
  categories = [],
  onSubmit,
  submitting = false,
  submitLabel = 'Save Product',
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

  const [images, setImages] = useState(
    initialData?.images?.length ? initialData.images : ['']
  );
  const [colors, setColors] = useState(
    initialData?.colors?.length
      ? initialData.colors
      : [{ name: 'Obsidian Black', hex: '#171717' }]
  );
  const [sizes, setSizes] = useState(
    initialData?.sizes?.length ? initialData.sizes : DEFAULT_SIZES
  );

  const [upper, setUpper] = useState(initialData?.specifications?.upper || '');
  const [midsole, setMidsole] = useState(initialData?.specifications?.midsole || '');
  const [outsole, setOutsole] = useState(initialData?.specifications?.outsole || '');
  const [weight, setWeight] = useState(initialData?.specifications?.weight || '');
  const [drop, setDrop] = useState(initialData?.specifications?.drop || '');

  const [formError, setFormError] = useState('');

  const handleSubmit = (e) => {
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
    if (price === '' || Number(price) < 0) {
      setFormError('Please enter a valid non-negative price.');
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

    onSubmit({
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
      sizes: cleanSizes,
      specifications: { upper, midsole, outsole, weight, drop },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {formError && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {formError}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-4 border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Basic Information
            </h2>

            <div>
              <label className="block text-xs font-medium text-neutral-700">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="STRIDE Apex Carbon 01"
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">Subtitle</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Marathon Tempo Runner"
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">Description *</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed footwear construction, cushioning, and use-case..."
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </section>

          {/* Images */}
          <section className="space-y-4 border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                Product Image URLs *
              </h2>
              <button
                type="button"
                onClick={() => setImages((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add URL
              </button>
            </div>

            <div className="space-y-3">
              {images.map((url, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) =>
                      setImages((prev) => prev.map((u, i) => (i === idx ? e.target.value : u)))
                    }
                    placeholder="https://images.unsplash.com/..."
                    className="flex-1 border border-neutral-300 px-3.5 py-2 text-xs focus:border-neutral-950 focus:outline-none"
                  />
                  {images.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Colors & Sizes */}
          <section className="space-y-6 border border-neutral-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                  Colors
                </h2>
                <button
                  type="button"
                  onClick={() => setColors((prev) => [...prev, { name: '', hex: '#171717' }])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Color
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {colors.map((c, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, hex: e.target.value } : item))
                        )
                      }
                      className="h-9 w-12 cursor-pointer border border-neutral-300 bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      placeholder="Color name (e.g. Obsidian Black)"
                      className="flex-1 border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setColors((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-neutral-200 pt-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                  UK Sizes &amp; Stock *
                </h2>
                <button
                  type="button"
                  onClick={() => setSizes((prev) => [...prev, { size: 'UK 11', stock: 0 }])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Size
                </button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {sizes.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2 border border-neutral-200 p-2.5">
                    <input
                      type="text"
                      value={s.size}
                      onChange={(e) =>
                        setSizes((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, size: e.target.value } : item))
                        )
                      }
                      placeholder="UK 8"
                      className="w-24 border border-neutral-300 px-2.5 py-1.5 text-xs focus:border-neutral-950 focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={s.stock}
                      onChange={(e) =>
                        setSizes((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, stock: e.target.value } : item
                          )
                        )
                      }
                      className="w-24 border border-neutral-300 px-2.5 py-1.5 text-xs focus:border-neutral-950 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSizes((prev) => prev.filter((_, i) => i !== idx))}
                      className="ml-auto text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Specifications */}
          <section className="space-y-4 border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Technical Specifications (Optional)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={upper}
                onChange={(e) => setUpper(e.target.value)}
                placeholder="Upper (e.g. Engineered Mono-Mesh)"
                className="border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
              />
              <input
                type="text"
                value={midsole}
                onChange={(e) => setMidsole(e.target.value)}
                placeholder="Midsole (e.g. Nitrogen EVA)"
                className="border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
              />
              <input
                type="text"
                value={outsole}
                onChange={(e) => setOutsole(e.target.value)}
                placeholder="Outsole (e.g. High-Abrasion Rubber)"
                className="border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Weight (218g)"
                  className="border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
                />
                <input
                  type="text"
                  value={drop}
                  onChange={(e) => setDrop(e.target.value)}
                  placeholder="Drop (8mm)"
                  className="border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <section className="space-y-4 border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Pricing &amp; Inventory
            </h2>

            <div>
              <label className="block text-xs font-medium text-neutral-700">Price (PKR) *</label>
              <input
                type="number"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="24500"
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="product-condition"
                className="block text-xs font-medium text-neutral-700"
              >
                Condition (out of 10) *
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
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">
                Compare-at Price (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">SKU *</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="STR-APX-001"
                className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </section>

          <section className="space-y-4 border border-neutral-200 bg-white p-6">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
              Organization
            </h2>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-neutral-700">Category *</label>
                <Link to="/seller/categories" className="text-[11px] text-neutral-500 underline">
                  Manage
                </Link>
              </div>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              >
                <option value="">Select category...</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-950 focus:outline-none"
              >
                <option value="active">Active (Visible on Storefront)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-2 text-xs font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-neutral-950"
              />
              Featured on Storefront
            </label>
          </section>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-neutral-950 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
