import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useProducts } from '../hooks/useProducts.js';
import { formatPKR, handleImageFallback } from '../utils/formatters.js';
import { productImage } from '../utils/images.js';
import ConditionScore from './ConditionScore.jsx';
import Dialog from './ui/Dialog.jsx';
import Notice from './ui/Notice.jsx';

const MAX_RESULTS = 6;

export default function SearchDialog({ onClose }) {
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const navigate = useNavigate();
  const { products, loading, error, retry } = useProducts(term ? { search: term } : {});

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 220);
    return () => clearTimeout(timer);
  }, [text]);

  const openProduct = (id) => {
    onClose();
    navigate(`/product/${id}`);
  };

  const showAll = () => {
    if (!text.trim()) return;
    onClose();
    navigate(`/shop?${new URLSearchParams({ search: text.trim() })}`);
  };

  return (
    <Dialog
      label="Search shoes"
      onClose={onClose}
      className="mx-auto mt-0 max-h-dvh w-[min(44rem,100vw)] overflow-y-auto sm:mt-[8vh] sm:max-h-[84dvh]"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          showAll();
        }}
        role="search"
        className="flex items-center gap-3 border-b border-line py-3 pr-16 pl-5">
        <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
        <input
          type="search"
          data-autofocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search sneakers, boots, joggers"
          aria-label="Search shoes"
          className="h-9 w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-neutral-500 focus-visible:shadow-none focus-visible:outline-none"
        />
      </form>

      <div className="px-5 py-5" aria-busy={loading}>
        {error ? (
          <Notice onRetry={retry}>{error}</Notice>
        ) : products.length === 0 ? (
          <p role="status" className="py-6 text-body">
            {loading ? 'Searching…' : `No shoes match “${term}”. Try a shorter word.`}
          </p>
        ) : (
          <ul className={`divide-y divide-line ${loading ? 'opacity-50' : ''}`}>
            {products.slice(0, MAX_RESULTS).map((item) => (
              <li key={item._id}>
                <button
                  type="button"
                  onClick={() => openProduct(item._id)}
                  className="flex w-full items-center gap-4 py-3 text-left hover:bg-photo"
                >
                  <img
                    {...productImage(item.images?.[0], '64px')}
                    alt=""
                    onError={handleImageFallback}
                    className="h-16 w-16 shrink-0 bg-photo object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{item.name}</span>
                    <span className="block text-[15px] text-body">
                      {item.category?.name || 'Shoes'}
                    </span>
                  </span>
                  <span className="figure shrink-0 text-xl">{formatPKR(item.price)}</span>
                  <ConditionScore value={item.condition} className="hidden sm:inline-block" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {term && !loading && products.length > MAX_RESULTS && (
          <button type="button" onClick={showAll} className="link mt-3 min-h-11">
            See all {products.length} matches
          </button>
        )}
      </div>
    </Dialog>
  );
}
