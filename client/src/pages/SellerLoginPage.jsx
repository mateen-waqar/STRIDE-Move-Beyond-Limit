import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

export default function SellerLoginPage() {
  const { isAuthenticated, isSeller, login, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated && isSeller) {
    return <Navigate to="/seller" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Seller email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: email.trim(), password });
      if (data.user?.role !== 'seller') {
        await logout();
        setError('Access denied. This portal is restricted to authorized STRIDE sellers.');
        return;
      }
      navigate('/seller', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid seller credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-12 text-white">
      <div className="w-full max-w-md border border-neutral-800 bg-neutral-900/70 p-8 sm:p-10">
        <div className="flex items-center gap-2.5 text-neutral-300">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-semibold tracking-[0.22em] uppercase">
            STRIDE Seller Console
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">
          Seller Sign In
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-neutral-400">
          Authorized store administrators only. Customer accounts cannot access the seller
          dashboard.
        </p>

        {error && (
          <div className="mt-6 border border-red-800 bg-red-950/60 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label
              htmlFor="seller-email"
              className="block text-xs font-semibold tracking-[0.14em] text-neutral-300 uppercase"
            >
              Seller Email
            </label>
            <input
              id="seller-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@stride.pk"
              className="mt-2 w-full border border-neutral-700 bg-neutral-950 px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="seller-password"
              className="block text-xs font-semibold tracking-[0.14em] text-neutral-300 uppercase"
            >
              Password
            </label>
            <div className="relative mt-2">
              <input
                id="seller-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter seller password"
                className="w-full border border-neutral-700 bg-neutral-950 py-3 pr-11 pl-4 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-white py-3.5 text-xs font-semibold tracking-[0.18em] text-neutral-950 uppercase transition-colors hover:bg-neutral-200 disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : 'Enter Dashboard'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-8 border-t border-neutral-800 pt-6 text-xs text-neutral-400">
          <Link to="/" className="hover:text-white">
            &larr; Return to STRIDE Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
