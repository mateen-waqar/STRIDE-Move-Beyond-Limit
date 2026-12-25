import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import Logo from '../components/Logo.jsx';
import Notice from '../components/ui/Notice.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';

export default function SellerLoginPage() {
  const { isAuthenticated, isSeller, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const destination = from ? `${from.pathname}${from.search || ''}` : '/seller';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated && isSeller) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: email.trim(), password });
      if (data.user?.role !== 'seller') {
        await logout().catch(() => {});
        setError('This account is not a seller account.');
        return;
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'We could not sign you in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-4 py-12 text-white">
      <Logo className="h-20" />
      <div className="mt-8 w-full max-w-md rounded-chip bg-white p-6 text-ink sm:p-9">
        <h1 className="display text-5xl">Seller sign in</h1>

        {error && <Notice className="mt-5">{error}</Notice>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div>
            <label htmlFor="seller-email" className="label">
              Email
            </label>
            <input
              id="seller-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </div>
          <PasswordField
            id="seller-password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary min-h-14 w-full text-lg"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
      <Link to="/" className="mt-7 underline underline-offset-4 hover:opacity-70">
        Back to the shop
      </Link>
    </div>
  );
}
