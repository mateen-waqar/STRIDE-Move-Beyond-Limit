import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import LoadFailed from './ui/LoadFailed.jsx';

export default function ProtectedRoute({ children, allowedRoles, redirectTo = '/login' }) {
  const { user, loading, unreachable, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <p role="status" className="shell py-20">
        Checking your account…
      </p>
    );
  }

  if (!isAuthenticated && unreachable) return <LoadFailed />;

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'seller' ? '/seller' : '/account'} replace />;
  }

  return children;
}
