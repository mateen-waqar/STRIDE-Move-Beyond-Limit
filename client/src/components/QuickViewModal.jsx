import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingBag, X } from 'lucide-react';
import { formatPKR } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';

export default function QuickViewModal({ product, onClose }) {
  const { addToCart } = useStorefront();
  const productId = product._id || product.id;
  const categoryLabel = product.category?.name || product.category || 'Footwear';
  const sizes = (product.sizes || []).map((s) => ({
    size: s.size,
    available: s.stock !== undefined ? s.stock > 0 : Boolean(s.available),
  }));

  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name || 'Default');
  const [selectedSize, setSelectedSize] = useState(
    sizes.find((s) => s.available)?.size || sizes[0]?.size || ''
  );
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addToCart(product, selectedSize, selectedColor, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="relative grid w-full max-w-3xl overflow-hidden bg-white shadow-2xl md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center bg-white text-neutral-900 hover:bg-neutral-100"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-square bg-neutral-100 md:aspect-auto">
          <img
            src={product.images?.[0]}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
              {categoryLabel} &bull; Men&rsquo;s Footwear
            </p>
            <h2 className="mt-2 text-xl font-semibold text-neutral-950">{product.name}</h2>
            <p className="mt-1 text-base font-semibold text-neutral-900">
              {formatPKR(product.price)}
            </p>
            {product.condition && (
              <p className="mt-1 text-xs text-neutral-600">Condition: {product.condition}/10</p>
            )}
            <p className="mt-4 text-xs leading-relaxed text-neutral-600">{product.description}</p>

            {(product.colors || []).length > 0 && (
              <div className="mt-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-neutral-700 uppercase">
                  Color: <span className="font-normal text-neutral-500">{selectedColor}</span>
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color.name)}
                      title={color.name}
                      className={`h-6 w-6 rounded-full border p-0.5 ${
                        selectedColor === color.name
                          ? 'border-neutral-950 ring-1 ring-neutral-950'
                          : 'border-neutral-300'
                      }`}
                    >
                      <span
                        className="block h-full w-full rounded-full"
                        style={{ backgroundColor: color.hex || '#171717' }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-neutral-700 uppercase">
                Select Size
              </p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {sizes.map((s) => (
                  <button
                    key={s.size}
                    type="button"
                    disabled={!s.available}
                    onClick={() => setSelectedSize(s.size)}
                    className={`border py-2 text-xs font-medium transition-colors ${
                      !s.available
                        ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 line-through'
                        : selectedSize === s.size
                          ? 'border-neutral-950 bg-neutral-950 text-white'
                          : 'border-neutral-300 text-neutral-900 hover:border-neutral-950'
                    }`}
                  >
                    {s.size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={handleAdd}
              className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition-colors hover:bg-neutral-800"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" />
                  Added to Bag
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  Add to Bag
                </>
              )}
            </button>

            <Link
              to={`/product/${productId}`}
              onClick={onClose}
              className="block w-full border border-neutral-300 py-2.5 text-center text-xs font-medium tracking-[0.14em] text-neutral-900 uppercase transition-colors hover:border-neutral-950"
            >
              View Full Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
