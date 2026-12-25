import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import Notice from '../components/ui/Notice.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';

export default function RegisterPage() {
  const { isAuthenticated, isSeller, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const customerDestination = location.state?.from?.pathname || '/account';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={isSeller ? '/seller' : customerDestination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Fill in every field.');
      return;
    }

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate(customerDestination, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'We could not create your account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 lg:py-20">
      <h1 className="display text-6xl">Create an account</h1>
      <p className="mt-3 text-body">Check out faster and follow your orders.</p>

      {error && <Notice className="mt-6">{error}</Notice>}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <div>
          <label htmlFor="register-name" className="label">
            Full name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="register-email" className="label">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>
        <PasswordField
          id="register-password"
          label="Password (at least 6 characters)"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordField
          id="register-confirm"
          label="Password again"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary min-h-14 w-full text-lg"
        >
          {submitting ? 'Creating your account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-8 border-t border-line pt-6">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="link">
          Sign in
        </Link>
      </p>
    </div>
  );
}
