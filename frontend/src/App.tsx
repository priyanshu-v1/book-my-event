import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AppLayout } from './components/AppLayout';
import { RequireAuth } from './components/RequireAuth';
import { RequireGuest } from './components/RequireGuest';
import { BookingsPage } from './pages/BookingsPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

/**
 * The route table (`specs/06`, "Screens and routes").
 *
 * One shared layout wraps every route, so a screen renders inside the header and brings only its own
 * title and content. The dashboard and My Bookings sit under `RequireAuth`, so a guest who reaches
 * either is sent to login instead, and the two authentication screens sit under `RequireGuest`, so a
 * visitor who is already signed in is sent to the dashboard rather than shown a second login. The
 * screens the later phases build arrive with the tasks that own them, and anything the table does not
 * answer is the not-found screen, which every visitor may see.
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route element={<RequireGuest />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
