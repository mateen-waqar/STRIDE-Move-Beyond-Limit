import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import {
  createCategory,
  deleteCategory,
  fetchSellerCategories,
  updateCategory,
} from '../../services/sellerService.js';

export default function SellerCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const data = await fetchSellerCategories();
      setCategories(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchSellerCategories()
      .then((data) => {
        if (active) {
          setCategories(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load categories.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setStatus('active');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || name.trim().length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateCategory(editingId, { name: name.trim(), description, status });
        setSuccess('Category updated.');
      } else {
        await createCategory({ name: name.trim(), description, status });
        setSuccess('Category created.');
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save category.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat._id);
    setName(cat.name);
    setDescription(cat.description || '');
    setStatus(cat.status || 'active');
    setError('');
    setSuccess('');
  };

  const handleDelete = async (cat) => {
    setError('');
    setSuccess('');
    if (cat.productCount > 0) {
      setError(`Cannot delete "${cat.name}" while ${cat.productCount} product(s) are assigned.`);
      return;
    }
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    try {
      await deleteCategory(cat._id);
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
      setSuccess('Category deleted.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
          Catalog Taxonomy
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">Categories</h1>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {success}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 border border-neutral-200 bg-white p-6"
        >
          <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>

          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Name * (Sneakers, Boots, or Joggers)
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Joggers"
              className="mt-1.5 w-full border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description..."
              className="mt-1.5 w-full border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1.5 w-full border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-1.5 bg-neutral-950 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingId ? 'Update' : 'Create'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-neutral-300 px-4 py-2.5 text-xs font-medium text-neutral-700 hover:border-neutral-950"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Table */}
        <div className="overflow-x-auto border border-neutral-200 bg-white lg:col-span-2">
          {loading ? (
            <div className="p-12 text-center text-xs text-neutral-500 uppercase">
              Loading categories...
            </div>
          ) : categories.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-500">
              No categories yet. Create your first footwear category on the left.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Slug</th>
                  <th className="px-5 py-3.5">Products</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {categories.map((cat) => (
                  <tr key={cat._id}>
                    <td className="px-5 py-4 font-medium text-neutral-950">{cat.name}</td>
                    <td className="px-5 py-4 font-mono text-neutral-500">{cat.slug}</td>
                    <td className="px-5 py-4 text-neutral-700">{cat.productCount ?? 0}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          cat.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {cat.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="inline-flex items-center gap-1 border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-900 hover:border-neutral-950"
                        >
                          <Edit2 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          className="inline-flex items-center gap-1 border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
