import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusSquare,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

const SIDEBAR_LINKS = [
  { label: 'Overview', to: '/seller', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/seller/products', icon: Package, end: true },
  { label: 'Add Product', to: '/seller/products/new', icon: PlusSquare },
  { label: 'Categories', to: '/seller/categories', icon: FolderTree },
  { label: 'Inventory', to: '/seller/inventory', icon: Boxes },
  { label: 'Orders', to: '/seller/orders', icon: ShoppingCart },
  { label: 'Customers', to: '/seller/customers', icon: Users },
  { label: 'Analytics', to: '/seller/analytics', icon: BarChart3 },
  { label: 'Store Settings', to: '/seller/settings', icon: Settings },
];

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/seller/login', { replace: true });
  };

  const renderNav = (onNavigate) => (
    <nav className="space-y-1">
      {SIDEBAR_LINKS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 text-xs font-medium tracking-[0.06em] transition-colors ${
                isActive
                  ? 'bg-white text-neutral-950'
                  : 'text-neutral-400 hover:bg-neutral-900 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-neutral-100 text-neutral-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-neutral-800 bg-neutral-950 p-6 text-neutral-100 lg:flex">
        <div className="space-y-8">
          <div className="border-b border-neutral-800 pb-5">
            <p className="text-sm font-bold tracking-[0.26em] text-white uppercase">STRIDE</p>
            <p className="mt-1 text-[11px] tracking-[0.14em] text-neutral-400 uppercase">
              Seller Console
            </p>
          </div>
          {renderNav()}
        </div>

        <div className="space-y-4 border-t border-neutral-800 pt-5">
          <div className="text-xs">
            <p className="font-medium text-white">{user?.name || 'Seller Admin'}</p>
            <p className="truncate text-[11px] text-neutral-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 text-xs text-neutral-400 transition-colors hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-neutral-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Storefront
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/60 lg:hidden">
          <div className="flex w-64 flex-col justify-between bg-neutral-950 p-6 text-neutral-100">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
                <span className="text-sm font-bold tracking-[0.24em] text-white uppercase">
                  STRIDE
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close sidebar"
                  className="text-neutral-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNav(() => setMobileOpen(false))}
            </div>

            <div className="space-y-3 border-t border-neutral-800 pt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 text-xs text-neutral-400 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-xs text-neutral-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Storefront
              </Link>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open seller menu"
              className="text-neutral-700 hover:text-neutral-950 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-semibold tracking-[0.16em] text-neutral-900 uppercase">
              STRIDE Seller Management
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/seller/products/new"
              className="hidden bg-neutral-950 px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-neutral-800 sm:inline-block"
            >
              + Add Product
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
