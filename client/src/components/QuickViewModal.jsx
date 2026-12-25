import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { formatPKR, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import ConditionScore from './ConditionScore.jsx';
import PurchaseOptions from './PurchaseOptions.jsx';
import Dialog from './ui/Dialog.jsx';

export default function QuickViewModal({ product, onClose }) {
  const photoRef = useRef(null);
  return (
    <Dialog
      label={product.name}
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[min(60rem,94vw)] overflow-y-auto"
    >
      <div className="grid md:grid-cols-2">
        <div className="aspect-square bg-photo md:aspect-auto">
          <img
            ref={photoRef}
            {...productImage(product.images?.[0], '(min-width: 768px) 30rem, 94vw')}
            alt={product.name}
            onError={handleImageFallback}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="p-6 pt-12 sm:p-8 sm:pt-14">
          <h2 className="display text-4xl">{product.name}</h2>
          <p className="mt-3 flex items-center gap-3">
            <span className="figure text-3xl">{formatPKR(product.price)}</span>
            <ConditionScore value={product.condition} />
          </p>
          <div className="mt-6">
            <PurchaseOptions product={product} photoRef={photoRef} />
          </div>
          <p className="mt-6">
            <Link to={`/product/${product._id}`} onClick={onClose} className="link">
              See all details
            </Link>
          </p>
        </div>
      </div>
    </Dialog>
  );
}
