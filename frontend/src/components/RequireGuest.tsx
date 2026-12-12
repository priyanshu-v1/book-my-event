import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '../context/authContext';

/**
 * The guard that keeps the authentication screens for a visitor with no session (`specs/06`,
 * "Screens and routes").
 *
 * A signed-in visitor who reaches login or registration is sent to the dashboard instead, because
 * there is nothing for them on those screens and signing in again as somebody else is not what they
 * came for. Whether one is signed in is the session's answer and nothing else's — the stored role is
 * a copy a screen draws from, never a permission — so this settles only which screen a route shows.
 */
export function RequireGuest() {
  const { session } = useAuth();

  if (session) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
