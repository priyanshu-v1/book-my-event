import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AppLayout } from './components/AppLayout';
import { NotFoundPage } from './pages/NotFoundPage';

/**
 * The route table (`specs/06`, "Screens and routes").
 *
 * One shared layout wraps every route, so a screen renders inside the header and brings only its
 * own title and content. The screens and the guards that protect them arrive with the tasks that
 * build them — `RequireAuth` and `RequireAdmin` already exist and their own suites pin them — so the
 * only route here is the one nobody has to build: anything the table does not answer is the
 * not-found screen, which every visitor may see.
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
