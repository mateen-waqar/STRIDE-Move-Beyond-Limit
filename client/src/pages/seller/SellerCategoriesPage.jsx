import { useCallback, useEffect, useState } from 'react';
import {
  createCategory,
  deleteCategory,
  fetchSellerCategories,
  updateCategory,
} from '../../services/sellerService.js';
import Notice from '../../components/ui/Notice.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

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
        <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Categories</h1>
      </div>

      {error && <Notice>{error}</Notice>}
      {success && <Notice tone="success">{success}</Notice>}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form */}
        <form onSubmit={handleSubmit} className="h-fit space-y-4 panel p-6">
          <h2 className="panel-title">{editingId ? 'Edit category' : 'Add a category'}</h2>

          <div>
            <label className="label">Name (sneakers, boots or joggers)</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Joggers"
              className="field"
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
              className="field"
            />
          </div>

          <div>
            <label className="label">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="field">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button type="submit" disabled={submitting} className="btn btn-primary flex-1">
              {editingId ? 'Save changes' : 'Add category'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="btn">
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Table */}
        <div className="overflow-x-auto panel lg:col-span-2">
          {loading ? (
            <div className="p-12 text-center text-[15px] text-body">Loading categories…</div>
          ) : categories.length === 0 ? (
            <div className="p-12 text-center text-[15px] text-body">No categories yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Web address</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat._id}>
                    <td className="font-medium text-ink">{cat.name}</td>
                    <td className="text-body">{cat.slug}</td>
                    <td className="text-body">{cat.productCount ?? 0}</td>
                    <td>
                      <StatusBadge status={cat.status} />
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <button type="button" onClick={() => startEdit(cat)} className="btn btn-sm">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          className="btn btn-danger btn-sm"
                        >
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
