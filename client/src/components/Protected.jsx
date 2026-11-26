import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, Loading } from './States.jsx';

/** Rută disponibilă doar rolului indicat (serverul verifică din nou drepturile). */
export default function Protected({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user.role !== role) return <ErrorState message="Nu aveți acces la această pagină." />;
  return <Outlet />;
}
