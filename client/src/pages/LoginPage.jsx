import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import Notice from '../components/ui/Notice.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';

export default function LoginPage() {
  const { isAuthenticated, isSeller, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    const customerDestination = location.state?.from?.pathname || '/account';
    return <Navigate to={isSeller ? '/seller' : customerDestination} replace />;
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
      const destination =
        data.user?.role === 'seller' ? '/seller' : location.state?.from?.pathname || '/account';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'We could not sign you in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 lg:py-20">
      <h1 className="display text-6xl">Sign in</h1>
      <p className="mt-3 text-body">See your orders, wishlist and bag on any device.</p>

      {error && <Notice className="mt-6">{error}</Notice>}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <div>
          <label htmlFor="login-email" className="label">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>
        <PasswordField
          id="login-password"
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

      <div className="mt-8 space-y-3 border-t border-line pt-6">
        <p>
          New to STRIDE?{' '}
          <Link to="/register" state={location.state} className="link">
            Create an account
          </Link>
        </p>
        <p>
          Managing the shop?{' '}
          <Link to="/seller/login" className="link">
            Seller sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
