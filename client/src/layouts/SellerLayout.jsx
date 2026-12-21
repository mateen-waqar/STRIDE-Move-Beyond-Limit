import { Link, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeft, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/seller/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-neutral-100 text-neutral-950">
      <aside className="hidden w-64 flex-col justify-between border-r border-neutral-200 bg-neutral-950 p-6 text-neutral-100 md:flex">
        <div className="space-y-8">
          <div className="flex items-center gap-2.5">
            <LayoutDashboard className="h-5 w-5 text-neutral-300" />
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] uppercase">STRIDE</p>
              <p className="text-[11px] text-neutral-400">Seller Console</p>
            </div>
          </div>

          <nav className="space-y-1 text-sm">
            <Link
              to="/seller"
              className="block rounded-lg bg-neutral-800 px-3 py-2 font-medium text-white"
            >
              Overview
            </Link>
          </nav>
        </div>

        <div className="space-y-4 border-t border-neutral-800 pt-4">
          <div className="text-xs">
            <p className="font-medium text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-neutral-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex w-full items-center gap-2 text-xs text-neutral-400 transition-colors hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs text-neutral-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Storefront
          </Link>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-6">
          <span className="text-sm font-medium text-neutral-900">Seller Dashboard</span>
          <div className="flex items-center gap-4 md:hidden">
            <Link to="/" className="text-xs text-neutral-600 hover:text-neutral-950">
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-medium text-neutral-900"
            >
              Sign Out
            </button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
