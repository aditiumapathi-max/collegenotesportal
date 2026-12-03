import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRole, children }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="full-center">
        <div className="spinner" />
        <p className="muted-text">Loading portal...</p>
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to={`/login/${allowedRole}`} replace />;
  }

  if (allowedRole && profile.role !== allowedRole) {
    return <Navigate to={`/${profile.role}/dashboard`} replace />;
  }

  return children;
}
