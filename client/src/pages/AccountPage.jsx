import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useStorefront } from '../hooks/useStorefront.js';
import Notice from '../components/ui/Notice.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { formatDate, pluralize } from '../utils/formatters.js';

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { cartCount, wishlist } = useStorefront();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleLogout = async () => {
    setError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setError('We could not sign you out. Check your connection and try again.');
    }
  };

  const links = [
    { label: 'Your orders', to: '/orders', note: 'See where your shoes are' },
    { label: 'Your bag', to: '/cart', note: pluralize(cartCount, 'pair') },
    { label: 'Wishlist', to: '/wishlist', note: `${pluralize(wishlist.length, 'pair')} saved` },
  ];

  return (
    <div className="shell py-8 pb-14 lg:py-12 lg:pb-20">
      <PageHeader title={`Hello, ${user?.name}`}>
        <button type="button" onClick={handleLogout} className="btn">
          Sign out
        </button>
      </PageHeader>

      {error && <Notice className="mt-6">{error}</Notice>}

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(20rem,1fr)] lg:gap-16">
        <ul className="grid gap-4 sm:grid-cols-3">
          {links.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="flex h-full flex-col justify-between gap-2 rounded-chip bg-bone p-6 hover:bg-photo sm:min-h-48"
              >
                <span className="display text-4xl">{link.label}</span>
                <span className="text-body">{link.note}</span>
              </Link>
            </li>
          ))}
        </ul>

        <section>
          <h2 className="text-xl font-bold">Your details</h2>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-body">Name</dt>
              <dd className="min-w-0 text-right break-words">{user?.name}</dd>
            </div>
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-body">Email</dt>
              <dd className="min-w-0 text-right break-all">{user?.email}</dd>
            </div>
            {user?.createdAt && (
              <div className="flex justify-between gap-6 py-3.5">
                <dt className="text-body">Joined</dt>
                <dd>{formatDate(user.createdAt)}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>
    </div>
  );
}
