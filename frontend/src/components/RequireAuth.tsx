import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/authContext';

/**
 * The guard that keeps a screen for a visitor who has a session (`specs/06`, "Screens and routes").
 *
 * A guest who reaches a protected route is sent to login instead of shown the screen, and the route
 * they were going to travels with them so signing in can return them to it. What this decides is
 * which screen to render, not what the caller may do: the API reads the token on every protected
 * call, and hiding an entry is a convenience rather than the protection itself.
 */
export function RequireAuth() {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
