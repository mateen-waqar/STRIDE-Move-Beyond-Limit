import { useState } from 'react';
import { useProducts } from '../hooks/useProducts.js';
import ProductGrid from '../components/ProductGrid.jsx';
import SortSelect from '../components/SortSelect.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

export default function CategoryPage() {
  const [sort, setSort] = useState('newest');
  const { products, loading, error, retry } = useProducts({ sort });

  return (
    <>
      <div className="bg-tag">
        <div className="shell pt-10 lg:pt-16">
          <PageHeader title="New in" intro="The latest pairs to reach the shop, newest first." />
        </div>
      </div>
      <div className="shell pb-14 lg:pb-20">
        <div className="flex justify-end py-5">
          <SortSelect value={sort} onChange={setSort} />
        </div>
        <ProductGrid
          products={products}
          loading={loading}
          error={error}
          onRetry={retry}
          empty={
            <EmptyState
              title="Nothing new just yet"
              text="New shoes are added as they come in. Check back soon."
            />
          }
        />
      </div>
    </>
  );
}
