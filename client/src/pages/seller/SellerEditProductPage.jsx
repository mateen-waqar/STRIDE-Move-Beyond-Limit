import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  fetchSellerCategories,
  fetchSellerProductById,
  updateProduct,
} from '../../services/sellerService.js';
import ProductForm from '../../components/seller/ProductForm.jsx';
import Notice from '../../components/ui/Notice.jsx';

export default function SellerEditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([fetchSellerProductById(id), fetchSellerCategories()])
      .then(([prod, cats]) => {
        setProduct(prod);
        setCategories(
          cats.filter(
            (c) =>
              // The product's own category stays in the list even when it is switched off
              c._id === prod.category?._id ||
              (c.status === 'active' &&
                ['sneakers', 'boots', 'joggers'].includes(c.slug?.toLowerCase()))
          )
        );
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load product.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setSaveError('');
    setSuccess('');
    try {
      const res = await updateProduct(id, payload);
      setProduct(res.product);
      setSuccess('Product saved.');
      setTimeout(() => navigate('/seller/products'), 800);
      return res.product;
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to update product.');
      return err.response?.data?.product;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/seller/products" className="link inline-flex min-h-11 items-center gap-2">
          <ArrowLeft className="h-3.5 w-3.5" />
          All products
        </Link>
        <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Edit product</h1>
      </div>

      {error && <Notice>{error}</Notice>}

      {success && <Notice tone="success">{success}</Notice>}

      {loading ? (
        <div className="panel p-12 text-center text-[15px] text-body">Loading product…</div>
      ) : product ? (
        <ProductForm
          initialData={product}
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          error={saveError}
          submitLabel="Save changes"
        />
      ) : null}
    </div>
  );
}
