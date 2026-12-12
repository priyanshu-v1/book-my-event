import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '../context/authContext';

/** What a visitor who is not an administrator is sent to the dashboard with. */
const ADMIN_ONLY_NOTICE = 'That screen is for administrators.';

/**
 * The guard that keeps the admin screens for an administrator (`specs/06`, "Screens and routes").
 *
 * The role it reads is the copy the login answer left in the browser, which is a decision about what
 * to show rather than a permission: the API reads the role from the token on every protected call
 * and is what keeps a normal user out of the data. The visitor is sent to the dashboard rather than
 * to login, because their session is not what the problem is, and the reason travels with them.
 *
 * A route that a guest may not see at all belongs under `RequireAuth` as well, which is what tells a
 * visitor with no session apart from a visitor whose role is not enough.
 */
export function RequireAdmin() {
  const { user } = useAuth();

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/" replace state={{ notice: ADMIN_ONLY_NOTICE }} />;
  }

  return <Outlet />;
}
