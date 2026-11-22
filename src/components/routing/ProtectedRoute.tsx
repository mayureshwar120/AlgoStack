import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export function ProtectedRoute() {
  const location = useLocation();
  const hydrate = useAuthStore((state) => state.hydrate);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!isAuthenticated && !localStorage.getItem('recallhub_session_token') && !localStorage.getItem('procode_session_token')) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
