import { Link, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Package, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useStorefront } from '../hooks/useStorefront.js';

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { cartCount, wishlist } = useStorefront();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
              Customer Profile
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
              Welcome, {user?.name}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-neutral-300 px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-neutral-900 uppercase transition-colors hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {/* Account Details */}
          <div className="border border-neutral-200 bg-neutral-50 p-6 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-neutral-700" />
              <h2 className="text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase">
                Account Information
              </h2>
            </div>

            <dl className="mt-6 divide-y divide-neutral-200 text-sm">
              <div className="flex justify-between py-3">
                <dt className="text-neutral-500">Full Name</dt>
                <dd className="font-medium text-neutral-950">{user?.name}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-neutral-500">Email</dt>
                <dd className="font-medium text-neutral-950">{user?.email}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-neutral-500">Account Role</dt>
                <dd className="font-medium text-neutral-950 capitalize">{user?.role}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-neutral-500">Member Since</dt>
                <dd className="font-medium text-neutral-950">
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-PK', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                    : '—'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <Link
              to="/orders"
              className="flex items-center justify-between border border-neutral-200 p-5 transition-colors hover:border-neutral-950"
            >
              <div className="flex items-center gap-3">
                <Package className="h-4 w-4 text-neutral-700" />
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-neutral-950 uppercase">
                    My Orders
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Track COD purchases</p>
                </div>
              </div>
            </Link>

            <Link
              to="/cart"
              className="flex items-center justify-between border border-neutral-200 p-5 transition-colors hover:border-neutral-950"
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-4 w-4 text-neutral-700" />
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-neutral-950 uppercase">
                    Shopping Bag
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">{cartCount} items</p>
                </div>
              </div>
            </Link>

            <Link
              to="/wishlist"
              className="flex items-center justify-between border border-neutral-200 p-5 transition-colors hover:border-neutral-950"
            >
              <div className="flex items-center gap-3">
                <Heart className="h-4 w-4 text-neutral-700" />
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-neutral-950 uppercase">
                    Wishlist
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">{wishlist.length} saved</p>
                </div>
              </div>
            </Link>

            <Link
              to="/shop"
              className="block bg-neutral-950 py-3.5 text-center text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
