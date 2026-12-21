import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  fetchSellerCategories,
  fetchSellerProductById,
  updateProduct,
} from '../../services/sellerService.js';
import ProductForm from '../../components/seller/ProductForm.jsx';

export default function SellerEditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([fetchSellerProductById(id), fetchSellerCategories()])
      .then(([prod, cats]) => {
        setProduct(prod);
        setCategories(
          cats.filter(
            (c) =>
              c.status === 'active' &&
              ['sneakers', 'boots', 'joggers'].includes(c.slug?.toLowerCase())
          )
        );
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load product.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await updateProduct(id, payload);
      setProduct(res.product);
      setSuccess('Product updated successfully.');
      setTimeout(() => navigate('/seller/products'), 800);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/seller/products"
          className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Products
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">
          Edit Product
        </h1>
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

      {loading ? (
        <div className="border border-neutral-200 bg-white p-12 text-center text-xs text-neutral-500 uppercase">
          Loading product...
        </div>
      ) : product ? (
        <ProductForm
          initialData={product}
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Update Product"
        />
      ) : null}
    </div>
  );
}
