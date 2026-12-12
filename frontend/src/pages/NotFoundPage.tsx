import { Link } from 'react-router-dom';

import { cn } from '../lib/cn';
import { FOCUS_RING } from '../lib/focusRing';

/**
 * The screen for an address the route table does not answer (`specs/06`, "Screens and routes").
 *
 * It says the address leads nowhere and offers one way back — the way to the dashboard, which is
 * where a signed-in visitor belongs and where a guest is sent on to login from by the guard that
 * protects it. It renders inside the layout like every other screen, so the header is still there.
 */
export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center py-16 text-center">
      <h1 className="text-display font-semibold text-ink">Page not found</h1>
      <p className="mt-4 text-body text-ink-muted">
        That address does not lead anywhere in this application.
      </p>
      <Link to="/" className={cn('mt-8 rounded-field text-primary hover:underline', FOCUS_RING)}>
        Back to the dashboard
      </Link>
    </div>
  );
}
