import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createProduct, fetchSellerCategories } from '../../services/sellerService.js';
import ProductForm from '../../components/seller/ProductForm.jsx';

export default function SellerNewProductPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSellerCategories()
      .then((cats) =>
        setCategories(
          cats.filter(
            (c) =>
              c.status === 'active' &&
              ['sneakers', 'boots', 'joggers'].includes(c.slug?.toLowerCase())
          )
        )
      )
      .catch((err) => setError(err.response?.data?.message || 'Unable to load categories.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError('');
    try {
      await createProduct(payload);
      navigate('/seller/products', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/seller/products"
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">
            Add New Product
          </h1>
        </div>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="border border-neutral-200 bg-white p-12 text-center text-xs text-neutral-500 uppercase">
          Loading form...
        </div>
      ) : (
        <ProductForm
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Create Product"
        />
      )}
    </div>
  );
}
