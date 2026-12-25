import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { formatPKR } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';
import { useAuth } from '../hooks/useAuth.js';
import Logo from './Logo.jsx';
import SearchDialog from './SearchDialog.jsx';

const NAV_LINKS = [
  { label: 'All shoes', to: '/shop' },
  { label: 'New in', to: '/new-arrivals' },
  { label: 'Sneakers', to: '/shop?category=Sneakers' },
  { label: 'Boots', to: '/shop?category=Boots' },
  { label: 'Joggers', to: '/shop?category=Joggers' },
];

/** NavLink ignores the query string, which would mark every /shop link as current at once. */
function isCurrent(to, { pathname, search }) {
  const [path, query = ''] = to.split('?');
  if (path !== pathname) return false;
  return (
    new URLSearchParams(query).get('category') === new URLSearchParams(search).get('category')
  );
}

function CountBadge({ count }) {
  if (count === 0) return null;
  return (
    <span className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center bg-tag px-1 text-[13px] leading-none font-bold text-ink">
      {count}
    </span>
  );
}

export default function Navbar() {
  const { cartCount, wishlist, isSearchOpen, setIsSearchOpen, storeSettings } = useStorefront();
  const { isAuthenticated, isSeller, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const accountPath = isAuthenticated ? (isSeller ? '/seller' : '/account') : '/login';
  const accountLabel = isAuthenticated
    ? isSeller
      ? 'Seller dashboard'
      : 'My account'
    : 'Sign in';
  const { shippingFee, freeShippingThreshold } = storeSettings;
  const alwaysFree = shippingFee === 0 || freeShippingThreshold === 0;

  return (
    <>
      <p className="bg-ink px-4 py-2 text-center text-sm font-medium text-white">
        Cash on delivery across Pakistan. Free delivery{' '}
        {alwaysFree ? 'on every order.' : `from ${formatPKR(freeShippingThreshold)}.`}
      </p>

      <header className="sticky top-0 z-40 border-b-2 border-ink bg-white">
        <div className="shell flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="icon-btn -ml-2.5 lg:hidden"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <Link to="/" aria-label="STRIDE home" onClick={() => setMenuOpen(false)}>
              <Logo tone="dark" className="h-10 lg:h-12" />
            </Link>
          </div>

          <nav aria-label="Main" className="hidden h-full lg:flex">
            {NAV_LINKS.map((item) => {
              const current = isCurrent(item.to, location);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={current ? 'page' : undefined}
                  className={`flex items-center px-4 font-semibold transition-colors ${
                    current ? 'bg-tag' : 'hover:bg-photo'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="-mr-2.5 flex items-center">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search shoes"
              className="icon-btn"
            >
              <Search className="h-[22px] w-[22px]" />
            </button>
            <Link
              to={accountPath}
              aria-label={isAuthenticated ? `${accountLabel} (${user?.name})` : accountLabel}
              title={accountLabel}
              className="icon-btn hidden sm:inline-flex"
            >
              <User className="h-[22px] w-[22px]" />
              {isAuthenticated && (
                <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-700" />
              )}
            </Link>
            <Link
              to="/wishlist"
              aria-label={`Wishlist, ${wishlist.length} saved`}
              className="icon-btn"
            >
              <Heart className="h-[22px] w-[22px]" />
              <CountBadge count={wishlist.length} />
            </Link>
            <Link to="/cart" aria-label={`Bag, ${cartCount} items`} className="icon-btn">
              <ShoppingBag className="h-[22px] w-[22px]" />
              <CountBadge count={cartCount} />
            </Link>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b-2 border-ink bg-white lg:hidden"
          >
            {[...NAV_LINKS, { label: accountLabel, to: accountPath }].map((item) => {
              const current = isCurrent(item.to, location);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  aria-current={current ? 'page' : undefined}
                  className={`display block border-t border-line px-4 py-4 text-xl ${
                    current ? 'bg-tag' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {isSearchOpen && <SearchDialog onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}
