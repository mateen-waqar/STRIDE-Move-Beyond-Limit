import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import {
  fetchSellerProducts,
  fetchSellerSettings,
  updateProductInventory,
} from '../../services/sellerService.js';

export default function SellerInventoryPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lowThreshold, setLowThreshold] = useState(5);
  const [savingId, setSavingId] = useState('');
  const [savedId, setSavedId] = useState('');

  useEffect(() => {
    let active = true;
    fetchSellerProducts({ sort: 'newest' })
      .then((data) => {
        if (active) {
          setProducts(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load inventory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    fetchSellerSettings()
      .then((settings) => {
        if (active) setLowThreshold(settings.lowStockThreshold);
      })
      .catch(() => {
        // Keep the default threshold if settings cannot be loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStockChange = (productId, sizeLabel, rawVal) => {
    const parsed = rawVal === '' ? '' : Math.max(0, Math.floor(Number(rawVal)));
    setProducts((prev) =>
      prev.map((p) => {
        if (p._id !== productId) return p;
        return {
          ...p,
          sizes: p.sizes.map((s) => (s.size === sizeLabel ? { ...s, stock: parsed } : s)),
        };
      })
    );
  };

  const handleSaveProductStock = async (product) => {
    setError('');
    const cleanSizes = product.sizes.map((s) => ({
      size: s.size,
      stock: s.stock === '' ? 0 : Math.max(0, Number(s.stock)),
    }));

    setSavingId(product._id);
    try {
      const res = await updateProductInventory(product._id, cleanSizes);
      setProducts((prev) => prev.map((p) => (p._id === product._id ? res.product : p)));
      setSavedId(product._id);
      setTimeout(() => setSavedId(''), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update inventory.');
    } finally {
      setSavingId('');
    }
  };

  const getStockStatus = (stock) => {
    const qty = Number(stock) || 0;
    if (qty <= 0) return { label: 'Out of Stock', cls: 'bg-red-50 text-red-700' };
    if (qty <= lowThreshold) return { label: 'Low Stock', cls: 'bg-amber-50 text-amber-700' };
    return { label: 'In Stock', cls: 'bg-emerald-50 text-emerald-700' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
            Stock Control
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
            Inventory
          </h1>
        </div>

        <div className="flex items-center gap-2 border border-neutral-300 bg-white px-3 py-2 text-xs">
          <label htmlFor="low-threshold" className="text-neutral-600">
            Low-stock threshold:
          </label>
          <input
            id="low-threshold"
            type="number"
            min="0"
            value={lowThreshold}
            onChange={(e) => setLowThreshold(Math.max(0, Number(e.target.value)))}
            className="w-14 border border-neutral-300 px-2 py-1 text-center font-medium focus:border-neutral-950 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto border border-neutral-200 bg-white">
        {loading ? (
          <div className="p-12 text-center text-xs text-neutral-500 uppercase">
            Loading inventory...
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No products in inventory yet.
          </div>
        ) : (
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">SKU</th>
                <th className="px-5 py-3.5">Size</th>
                <th className="px-5 py-3.5">Available Stock</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {products.flatMap((product) =>
                product.sizes.map((s, idx) => {
                  const status = getStockStatus(s.stock);
                  return (
                    <tr key={`${product._id}-${s.size}`} className="hover:bg-neutral-50/70">
                      <td className="px-5 py-3 font-medium text-neutral-950">
                        {idx === 0 ? product.name : ''}
                      </td>
                      <td className="px-5 py-3 font-mono text-neutral-600">
                        {idx === 0 ? product.sku : ''}
                      </td>
                      <td className="px-5 py-3 font-medium text-neutral-900">{s.size}</td>
                      <td className="px-5 py-3">
                        <input
                          type="number"
                          min="0"
                          value={s.stock}
                          onChange={(e) => handleStockChange(product._id, s.size, e.target.value)}
                          className="w-20 border border-neutral-300 px-2.5 py-1 text-xs focus:border-neutral-950 focus:outline-none"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase ${status.cls}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {idx === 0 && (
                          <button
                            type="button"
                            disabled={savingId === product._id}
                            onClick={() => handleSaveProductStock(product)}
                            className="inline-flex items-center gap-1.5 bg-neutral-950 px-3 py-1.5 text-[11px] font-semibold text-white uppercase hover:bg-neutral-800 disabled:opacity-50"
                          >
                            {savedId === product._id ? (
                              <>
                                <Check className="h-3 w-3" />
                                Saved
                              </>
                            ) : (
                              <>
                                <Save className="h-3 w-3" />
                                Save
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
