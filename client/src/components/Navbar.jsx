import { Link, useLocation } from 'react-router-dom';
import { Heart, Search, ShoppingBag, User } from 'lucide-react';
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
  return new URLSearchParams(query).get('category') === new URLSearchParams(search).get('category');
}

function CountBadge({ count }) {
  if (count === 0) return null;
  return (
    <span className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[13px] leading-none font-bold text-ink">
      {count}
    </span>
  );
}

function NavLinks({ location, className }) {
  return (
    <nav aria-label="Main" className={className}>
      {NAV_LINKS.map((item) => {
        const current = isCurrent(item.to, location);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={current ? 'page' : undefined}
            className={`py-3 font-semibold whitespace-nowrap decoration-2 underline-offset-8 transition-opacity lg:px-3.5 ${
              current ? 'underline' : 'hover:opacity-65'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Navbar() {
  const { cartCount, wishlist, isSearchOpen, setIsSearchOpen, storeSettings } = useStorefront();
  const { isAuthenticated, isSeller, user } = useAuth();
  const location = useLocation();

  const accountPath = isAuthenticated ? (isSeller ? '/seller' : '/account') : '/login';
  const accountLabel = isAuthenticated ? (isSeller ? 'Seller dashboard' : 'My account') : 'Sign in';
  const { shippingFee, freeShippingThreshold } = storeSettings;
  const alwaysFree = shippingFee === 0 || freeShippingThreshold === 0;

  return (
    <>
      <p className="bg-ink px-4 py-2 text-center text-sm text-balance font-medium text-white">
        Cash on delivery across Pakistan. Free delivery{' '}
        <span className="whitespace-nowrap">
          {alwaysFree ? 'on every order.' : `from ${formatPKR(freeShippingThreshold)}.`}
        </span>
      </p>

      <header className="sticky top-0 z-40 bg-ink text-white">
        <div className="shell flex h-[4.5rem] items-center justify-between gap-4">
          <Link to="/" aria-label="STRIDE home">
            <Logo className="h-11 lg:h-12" />
          </Link>

          <NavLinks location={location} className="hidden lg:flex" />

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
              className="icon-btn"
            >
              <User className="h-[22px] w-[22px]" />
              {isAuthenticated && (
                <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full border-2 border-ink bg-green-400" />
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
            <Link to="/cart" data-bag aria-label={`Bag, ${cartCount} items`} className="icon-btn">
              <ShoppingBag className="h-[22px] w-[22px]" />
              <CountBadge count={cartCount} />
            </Link>
          </div>
        </div>
      </header>

      {/* Outside the sticky bar, so on phones only the logo and icons stay in view */}
      <div className="bg-ink text-white lg:hidden">
        <NavLinks
          location={location}
          className="shell flex justify-between text-[15px] sm:text-base"
        />
      </div>

      {isSearchOpen && <SearchDialog onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}
