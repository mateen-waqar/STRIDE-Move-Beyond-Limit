import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import Logo from '../components/Logo.jsx';
import Notice from '../components/ui/Notice.jsx';

const LINKS = [
  { label: 'Overview', to: '/seller', end: true },
  { label: 'Products', to: '/seller/products' },
  { label: 'Categories', to: '/seller/categories' },
  { label: 'Inventory', to: '/seller/inventory' },
  { label: 'Orders', to: '/seller/orders' },
  { label: 'Customers', to: '/seller/customers' },
  { label: 'Analytics', to: '/seller/analytics' },
  { label: 'Store settings', to: '/seller/settings' },
];

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState('');
  const MenuIcon = menuOpen ? X : Menu;

  const handleLogout = async () => {
    setError('');
    try {
      await logout();
      navigate('/seller/login', { replace: true });
    } catch {
      setError('We could not sign you out. Check your connection and try again.');
      setMenuOpen(false);
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="min-h-screen bg-bone text-ink lg:flex">
      <aside className="z-30 bg-ink px-4 py-3 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:py-7">
        <div className="flex items-center justify-between lg:px-4">
          <Link to="/seller" aria-label="Seller overview">
            <Logo className="h-12 lg:h-16" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="seller-menu"
            aria-label="Menu"
            className="icon-btn lg:hidden"
          >
            <MenuIcon className="h-6 w-6" />
          </button>
        </div>

        <div
          id="seller-menu"
          className={`${menuOpen ? 'flex' : 'hidden'} flex-1 flex-col gap-6 pt-4 lg:flex lg:pt-7`}
        >
          <nav aria-label="Seller" className="grid gap-0.5">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-chip px-4 py-3 font-semibold ${
                    isActive ? 'bg-oxblood' : 'hover:bg-white/10'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto px-4 pb-2 text-[#d9d5cf]">
            <p className="font-semibold break-words text-white">{user?.name}</p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              <Link to="/" className="py-2 hover:underline">
                See the shop
              </Link>
              <button type="button" onClick={handleLogout} className="py-2 hover:underline">
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-[clamp(1.5rem,3vw,2.75rem)] lg:py-10">
        {error && <Notice className="mb-6">{error}</Notice>}
        <Outlet />
      </main>
    </div>
  );
}
