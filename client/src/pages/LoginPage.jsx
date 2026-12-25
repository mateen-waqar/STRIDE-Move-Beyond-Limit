import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginPage() {
  const { isAuthenticated, isSeller, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (isAuthenticated) {
    const customerDestination = location.state?.from?.pathname || '/account';
    return <Navigate to={isSeller ? '/seller' : customerDestination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: email.trim(), password });
      setSuccess('Signed in successfully. Redirecting...');
      const destination =
        data.user?.role === 'seller'
          ? '/seller'
          : location.state?.from?.pathname || '/account';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
          STRIDE Account
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">Sign In</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Access your STRIDE profile, saved wishlist, and order history.
        </p>

        {error && (
          <div className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-2 w-full border border-neutral-300 px-4 py-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold tracking-[0.14em] text-neutral-800 uppercase"
            >
              Password
            </label>
            <div className="relative mt-2">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full border border-neutral-300 py-3 pr-11 pl-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 hover:text-neutral-950"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-neutral-950 py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase transition-colors hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-8 space-y-3 border-t border-neutral-200 pt-6 text-xs text-neutral-600">
          <p>
            New to STRIDE?{' '}
            <Link to="/register" className="font-semibold text-neutral-950 underline underline-offset-4">
              Create an account
            </Link>
          </p>
          <p>
            Managing the store?{' '}
            <Link
              to="/seller/login"
              className="font-semibold text-neutral-950 underline underline-offset-4"
            >
              Seller Portal Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
