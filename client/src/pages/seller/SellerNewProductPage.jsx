import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createProduct, fetchSellerCategories } from '../../services/sellerService.js';
import ProductForm from '../../components/seller/ProductForm.jsx';
import Notice from '../../components/ui/Notice.jsx';

export default function SellerNewProductPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');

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
    setSaveError('');
    try {
      await createProduct(payload);
      navigate('/seller/products', { replace: true });
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to create product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/seller/products" className="link inline-flex min-h-11 items-center gap-2">
            <ArrowLeft className="h-3.5 w-3.5" />
            All products
          </Link>
          <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Add a product</h1>
        </div>
      </div>

      {error && <Notice>{error}</Notice>}

      {loading ? (
        <div className="panel p-12 text-center text-[15px] text-body">Loading form…</div>
      ) : (
        <ProductForm
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          error={saveError}
          submitLabel="Add product"
        />
      )}
    </div>
  );
}
