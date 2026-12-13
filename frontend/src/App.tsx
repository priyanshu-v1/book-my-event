import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AppLayout } from './components/AppLayout';
import { RequireAdmin } from './components/RequireAdmin';
import { RequireAuth } from './components/RequireAuth';
import { RequireGuest } from './components/RequireGuest';
import { AdminEventsPage } from './pages/AdminEventsPage';
import { BookingsPage } from './pages/BookingsPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditEventPage } from './pages/EditEventPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

/**
 * The route table (`specs/06`, "Screens and routes").
 *
 * One shared layout wraps every route, so a screen renders inside the header and brings only its own
 * title and content. The dashboard, My Bookings and the three admin screens sit under `RequireAuth`,
 * so a guest who reaches any of them is sent to login instead, and the two authentication screens
 * sit under `RequireGuest`, so a visitor who is already signed in is sent to the dashboard rather
 * than shown a second login. The admin screens sit under `RequireAdmin` as well, which is what
 * keeps a normal user off them while leaving their session alone: hiding the navigation entry is a
 * convenience, and the guard is what keeps a visitor off a screen ("Business rules" 7). Anything the
 * table does not answer is the not-found screen, which every visitor may see.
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
            <Route element={<RequireAdmin />}>
              <Route path="/admin/events" element={<AdminEventsPage />} />
              <Route path="/admin/events/new" element={<CreateEventPage />} />
              <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
