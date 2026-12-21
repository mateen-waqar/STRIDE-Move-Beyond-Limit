import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import {
  deleteProduct,
  fetchSellerCategories,
  fetchSellerProducts,
} from '../../services/sellerService.js';
import { formatPKR } from '../../utils/formatters.js';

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prods, cats] = await Promise.all([
        fetchSellerProducts({ search, category, status, sort }),
        fetchSellerCategories(),
      ]);
      setProducts(prods);
      setCategories(
        cats.filter((c) => ['sneakers', 'boots', 'joggers'].includes(c.slug?.toLowerCase()))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load products.');
    } finally {
      setLoading(false);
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
          <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
            Catalog Management
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">Products</h1>
        </div>
        <Link
          to="/seller/products/new"
          className="inline-flex items-center gap-2 bg-neutral-950 px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or SKU..."
            className="w-full border border-neutral-300 py-2 pr-3 pl-9 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
        >
          <option value="newest">Sort: Newest</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto border border-neutral-200 bg-white">
        {loading ? (
          <div className="p-12 text-center text-xs tracking-[0.16em] text-neutral-500 uppercase">
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-neutral-950">No products found</p>
            <p className="mt-1 text-xs text-neutral-500">
              Create your first footwear product or adjust your filters.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">SKU</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Stock</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {products.map((product) => {
                const totalStock = (product.sizes || []).reduce((sum, s) => sum + s.stock, 0);
                return (
                  <tr key={product._id} className="hover:bg-neutral-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images?.[0]}
                          alt={product.name}
                          className="h-11 w-11 bg-neutral-100 object-cover"
                        />
                        <div>
                          <p className="font-medium text-neutral-950">{product.name}</p>
                          <p className="text-[11px] text-neutral-500">Men&rsquo;s Footwear</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono text-neutral-700">{product.sku}</td>
                    <td className="px-5 py-4 text-neutral-700">
                      {product.category?.name || 'Uncategorized'}
                    </td>
                    <td className="px-5 py-4 font-medium text-neutral-950">
                      {formatPKR(product.price)}
                    </td>
                    <td className="px-5 py-4 text-neutral-700">{totalStock} pairs</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          product.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : product.status === 'draft'
                              ? 'bg-neutral-100 text-neutral-600'
                              : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/seller/products/${product._id}/edit`}
                          className="inline-flex items-center gap-1 border border-neutral-300 px-2.5 py-1.5 text-[11px] font-medium text-neutral-900 hover:border-neutral-950"
                        >
                          <Edit2 className="h-3 w-3" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === product._id}
                          onClick={() => handleDelete(product)}
                          className="inline-flex items-center gap-1 border border-red-200 px-2.5 py-1.5 text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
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
