import { Fragment, useEffect, useState } from 'react';
import {
  fetchSellerProducts,
  fetchSellerSettings,
  updateProductInventory,
} from '../../services/sellerService.js';
import { withPreviousStock } from '../../utils/stock.js';
import Notice from '../../components/ui/Notice.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

export default function SellerInventoryPage() {
  const [products, setProducts] = useState([]);
  const [savedSizes, setSavedSizes] = useState({}); // stock as last loaded, by product
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lowThreshold, setLowThreshold] = useState(5);
  const [savingId, setSavingId] = useState('');
  const [saveError, setSaveError] = useState({ id: '', message: '' });
  const [savedId, setSavedId] = useState('');

  useEffect(() => {
    let active = true;
    fetchSellerProducts({ sort: 'newest' })
      .then((data) => {
        if (active) {
          setProducts(data);
          setSavedSizes(Object.fromEntries(data.map((p) => [p._id, p.sizes])));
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

  const showSavedProduct = (product) => {
    setProducts((prev) => prev.map((p) => (p._id === product._id ? product : p)));
    setSavedSizes((prev) => ({ ...prev, [product._id]: product.sizes }));
  };

  const handleSaveProductStock = async (product) => {
    setSaveError({ id: '', message: '' });
    const cleanSizes = product.sizes.map((s) => ({
      size: s.size,
      stock: s.stock === '' ? 0 : Math.max(0, Number(s.stock)),
    }));

    setSavingId(product._id);
    try {
      const res = await updateProductInventory(
        product._id,
        withPreviousStock(cleanSizes, savedSizes[product._id])
      );
      showSavedProduct(res.product);
      setSavedId(product._id);
      setTimeout(() => setSavedId(''), 1800);
    } catch (err) {
      if (err.response?.data?.product) showSavedProduct(err.response.data.product);
      setSaveError({
        id: product._id,
        message: err.response?.data?.message || 'Failed to update inventory.',
      });
    } finally {
      setSavingId('');
    }
  };

  const getStockStatus = (stock) => {
    const pairs = Number(stock) || 0;
    if (pairs <= 0) return 'sold out';
    return pairs <= lowThreshold ? 'low' : 'in stock';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Inventory</h1>
        </div>

        <div className="flex items-center gap-2 text-[15px]">
          <label htmlFor="low-threshold" className="text-body">
            Show as low at
          </label>
          <input
            id="low-threshold"
            type="number"
            min="0"
            value={lowThreshold}
            onChange={(e) => setLowThreshold(Math.max(0, Number(e.target.value)))}
            className="field field-sm w-16"
          />
        </div>
      </div>

      {error && <Notice>{error}</Notice>}

      <div className="overflow-x-auto panel">
        {loading ? (
          <div className="p-12 text-center text-[15px] text-body">Loading inventory…</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-[15px] text-body">
            No products in inventory yet.
          </div>
        ) : (
          <table className="data-table sm:min-w-[45rem]">
            <thead>
              <tr>
                <th>Product</th>
                <th className="hidden sm:table-cell">SKU</th>
                <th>Size</th>
                <th>Pairs</th>
                <th>Stock</th>
                <th>
                  <span className="sr-only">Save</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <Fragment key={product._id}>
                  {saveError.id === product._id && (
                    <tr>
                      <td colSpan={6}>
                        <Notice>{saveError.message}</Notice>
                      </td>
                    </tr>
                  )}
                  {product.sizes.map((s, idx) => (
                    <tr key={s.size}>
                      <td className="font-medium text-ink">{idx === 0 ? product.name : ''}</td>
                      <td className="hidden whitespace-nowrap text-body sm:table-cell">
                        {idx === 0 ? product.sku : ''}
                      </td>
                      <td className="font-semibold whitespace-nowrap">{s.size}</td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={s.stock}
                          onChange={(e) => handleStockChange(product._id, s.size, e.target.value)}
                          aria-label={`Pairs of ${product.name} in ${s.size}`}
                          className="field field-sm w-16 sm:w-20"
                        />
                      </td>
                      <td>
                        <StatusBadge status={getStockStatus(s.stock)} />
                      </td>
                      <td className="text-right">
                        {idx === 0 && (
                          <button
                            type="button"
                            disabled={savingId === product._id}
                            onClick={() => handleSaveProductStock(product)}
                            className="btn btn-primary btn-sm"
                          >
                            {savedId === product._id ? 'Saved' : 'Save'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
