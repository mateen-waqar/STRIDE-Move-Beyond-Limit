import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { fetchPublicProducts } from '../services/productService.js';
import { formatPKR } from '../utils/formatters.js';
import { useStorefront } from '../hooks/useStorefront.js';
import { useAuth } from '../hooks/useAuth.js';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'New Arrivals', to: '/new-arrivals' },
  { label: 'Sneakers', to: '/shop?category=Sneakers' },
  { label: 'Casual', to: '/shop?category=Casual%20Shoes' },
  { label: 'Formal', to: '/shop?category=Formal%20Shoes' },
  { label: 'Sports', to: '/shop?category=Sports%20Shoes' },
  { label: 'Boots', to: '/shop?category=Boots' },
];

export default function Navbar() {
  const { cartCount, wishlist, isSearchOpen, setIsSearchOpen } = useStorefront();
  const { isAuthenticated, isSeller, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSearchOpen) return;

    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      setSearchError('');
      fetchPublicProducts(searchQuery.trim() ? { search: searchQuery.trim() } : {})
        .then((items) => {
          if (active) setSearchResults(items.slice(0, 6));
        })
        .catch((err) => {
          if (active) {
            setSearchError(err.response?.data?.message || 'Unable to search products.');
            setSearchResults([]);
          }
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isSearchOpen, searchQuery]);

  const handleSelectProduct = (id) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    navigate(`/product/${id}`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center text-neutral-900 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              to="/"
              className="text-base font-bold tracking-[0.28em] text-neutral-950 uppercase"
            >
              STRIDE
            </Link>
          </div>

          <nav className="hidden items-center gap-5 lg:flex">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/' || item.to === '/shop'}
                className={({ isActive }) =>
                  `text-[11px] font-medium tracking-[0.14em] uppercase transition-colors ${
                    isActive
                      ? 'text-neutral-950 underline decoration-neutral-950 decoration-2 underline-offset-8'
                      : 'text-neutral-500 hover:text-neutral-950'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search footwear"
              className="inline-flex h-9 w-9 items-center justify-center text-neutral-700 transition-colors hover:text-neutral-950"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <Link
              to={isAuthenticated ? (isSeller ? '/seller' : '/account') : '/login'}
              aria-label={isAuthenticated ? `Account (${user?.name})` : 'Sign in'}
              title={isAuthenticated ? (isSeller ? 'Seller Dashboard' : 'My Account') : 'Sign In'}
              className="relative inline-flex h-9 w-9 items-center justify-center text-neutral-700 transition-colors hover:text-neutral-950"
            >
              <User className="h-[18px] w-[18px]" />
              {isAuthenticated && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-600" />
              )}
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative inline-flex h-9 w-9 items-center justify-center text-neutral-700 transition-colors hover:text-neutral-950"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-950 px-1 text-[10px] font-semibold text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping Bag"
              className="relative inline-flex h-9 w-9 items-center justify-center text-neutral-700 transition-colors hover:text-neutral-950"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-950 px-1 text-[10px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="border-t border-neutral-200 bg-white px-4 py-4 lg:hidden">
            <nav className="flex flex-col space-y-3">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `py-1.5 text-xs font-medium tracking-[0.16em] uppercase ${
                      isActive ? 'text-neutral-950' : 'text-neutral-500'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to={isAuthenticated ? (isSeller ? '/seller' : '/account') : '/login'}
                onClick={() => setMobileOpen(false)}
                className="border-t border-neutral-100 pt-3 text-xs font-medium tracking-[0.16em] text-neutral-700 uppercase"
              >
                {isAuthenticated ? (isSeller ? 'Seller Dashboard' : 'My Account') : 'Sign In'}
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-xs">
          <div className="w-full max-w-2xl border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-neutral-200 pb-3">
              <Search className="h-4 w-4 text-neutral-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search runners, sneakers, trainers..."
                className="w-full bg-transparent text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="text-neutral-400 hover:text-neutral-950"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-neutral-400 uppercase">
                {searchQuery.trim() ? 'Matching Footwear' : 'Latest Releases'}
              </p>
              {searching ? (
                <p className="py-6 text-xs text-neutral-500">Searching catalog...</p>
              ) : searchError ? (
                <p className="py-6 text-xs text-red-600">{searchError}</p>
              ) : searchResults.length === 0 ? (
                <p className="py-6 text-sm text-neutral-500">
                  No footwear found{searchQuery.trim() ? ` matching "${searchQuery}"` : ''}.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-neutral-100">
                  {searchResults.map((item) => (
                    <li key={item._id}>
                      <button
                        type="button"
                        onClick={() => handleSelectProduct(item._id)}
                        className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:bg-neutral-50"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.images?.[0]}
                            alt={item.name}
                            className="h-12 w-12 bg-neutral-100 object-cover"
                          />
                          <div>
                            <p className="text-sm font-medium text-neutral-950">{item.name}</p>
                            <p className="text-xs text-neutral-500">
                              {item.category?.name || 'Footwear'}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-neutral-900">
                          {formatPKR(item.price)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
