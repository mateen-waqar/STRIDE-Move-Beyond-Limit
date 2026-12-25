import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  deleteProduct,
  fetchSellerCategories,
  fetchSellerProducts,
} from '../../services/sellerService.js';
import { formatPKR, pluralize } from '../../utils/formatters.js';
import Notice from '../../components/ui/Notice.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

export default function SellerProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [deletingId, setDeletingId] = useState('');

  // A slow answer to an earlier search must not replace the results of the latest one
  const latestRequest = useRef(0);
  const loadData = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const [prods, cats] = await Promise.all([
        fetchSellerProducts({ search, category, status, sort }),
        fetchSellerCategories(),
      ]);
      if (request !== latestRequest.current) return;
      setProducts(prods);
      setCategories(
        cats.filter((c) => ['sneakers', 'boots', 'joggers'].includes(c.slug?.toLowerCase()))
      );
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err.response?.data?.message || 'Unable to load products.');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [search, category, status, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" (SKU: ${product.sku})?`)) return;
    setDeletingId(product._id);
    try {
      await deleteProduct(product._id);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product.');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Products</h1>
        </div>
        <Link to="/seller/products/new" className="btn btn-primary">
          Add a product
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 panel p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
            placeholder="Name or SKU"
            className="field pr-3 pl-9"
          />
        </div>

        <select
          value={category}
          aria-label="Category"
          onChange={(e) => setCategory(e.target.value)}
          className="field"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          aria-label="Status"
          onChange={(e) => setStatus(e.target.value)}
          className="field"
        >
          <option value="all">Any status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>

        <select
          value={sort}
          aria-label="Sort"
          onChange={(e) => setSort(e.target.value)}
          className="field"
        >
          <option value="newest">Newest first</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </div>

      {error && <Notice>{error}</Notice>}

      {/* Table */}
      <div className="overflow-x-auto panel">
        {loading ? (
          <div className="p-12 text-center text-[15px] text-body">Loading products…</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-medium text-ink">No products match</p>
            <p className="mt-1 text-[15px] text-body">Try other filters, or add a product.</p>
          </div>
        ) : (
          <table className="data-table min-w-[40rem]">
            <thead>
              <tr>
                <th>Product</th>
                <th className="hidden sm:table-cell">SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const totalStock = (product.sizes || []).reduce((sum, s) => sum + s.stock, 0);
                return (
                  <tr key={product._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images?.[0]}
                          alt={product.name}
                          className="h-11 w-11 bg-photo object-cover"
                        />
                        <p className="font-semibold">{product.name}</p>
                      </div>
                    </td>
                    <td className="hidden whitespace-nowrap text-body sm:table-cell">
                      {product.sku}
                    </td>
                    <td className="text-body">{product.category?.name || 'Uncategorized'}</td>
                    <td className="font-semibold whitespace-nowrap">{formatPKR(product.price)}</td>
                    <td className="whitespace-nowrap text-body">{pluralize(totalStock, 'pair')}</td>
                    <td>
                      <StatusBadge status={product.status} />
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link to={`/seller/products/${product._id}/edit`} className="btn btn-sm">
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === product._id}
                          onClick={() => handleDelete(product)}
                          className="btn btn-danger btn-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
