import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { cn } from '../lib/cn';
import { PAGE_COLUMN } from '../lib/pageColumn';
import { AppHeader } from './AppHeader';
import { Notice } from './Notice';

/** The reason a guard sent the visitor here, when its redirect carried one. */
function noticeFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const { notice } = state as { notice?: unknown };

  return typeof notice === 'string' ? notice : null;
}

/**
 * The shared layout (`specs/06`, "Layout and navigation" and "Feedback and states").
 *
 * Every screen renders inside it, so it owns what they all share: the header above the page, which
 * holds the navigation and the session controls, and the one place a reason a guard carried is
 * shown. That reason travelled in the history entry the guard replaced, so it is read once, taken
 * out of that entry — a fresh visit does not repeat a message about a screen the visitor has
 * already been sent to — and it stops being shown as soon as they move on, because it explains the
 * screen they were looking at rather than being a message of their own. Only an entry that carried
 * a reason is emptied: the route a guard interrupted travels the same way (`RequireAuth`), and the
 * screen that reads it still has to find it there.
 */
export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  // Read once, in the initialiser: the effect below takes the reason out of the entry it arrived in.
  const [reason] = useState(() => ({
    path: location.pathname,
    notice: noticeFrom(location.state),
  }));

  useEffect(() => {
    if (noticeFrom(location.state) !== null) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const notice = reason.path === location.pathname ? reason.notice : null;

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <AppHeader />
      <main className={cn(PAGE_COLUMN, 'flex-1 py-8')}>
        {notice ? <Notice className="mb-6">{notice}</Notice> : null}
        <Outlet />
      </main>
    </div>
  );
}
