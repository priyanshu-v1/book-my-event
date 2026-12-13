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
 * shown. That reason travelled in the history entry the guard replaced, so it is taken out of that
 * entry — a fresh visit does not repeat a message about a screen the visitor has already been sent
 * to — and it stops being shown as soon as they move on, because it explains the screen they were
 * looking at rather than being a message of their own. Only an entry that carried a reason is
 * emptied: the route a guard interrupted travels the same way (`RequireAuth`), and the screen that
 * reads it still has to find it there.
 *
 * The reason itself is read by `ReasonNotice`, which the layout mounts per address, because this
 * layout is not remounted when a guard sends a visitor on: the same instance wraps the screen they
 * asked for and the screen they are sent to.
 */
export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (noticeFrom(location.state) !== null) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <AppHeader />
      <main className={cn(PAGE_COLUMN, 'flex-1 py-8')}>
        <ReasonNotice key={location.pathname} />
        <Outlet />
      </main>
    </div>
  );
}

/**
 * The one notice the layout shows: the reason a guard carried.
 *
 * It reads that reason once, when it is mounted, because emptying the entry it came in is exactly
 * what would erase it on the spot. It is keyed by the address the visitor arrived at, and that is
 * what tells the two cases apart: a new address mounts this again and takes the reason the new entry
 * carries, while emptying the entry is not a move — so the message stays while the visitor stays,
 * and goes as soon as they go anywhere else. A guard always sends a visitor somewhere other than the
 * address they asked for, which is what makes the address a sound key.
 */
function ReasonNotice() {
  const location = useLocation();
  const [notice] = useState(() => noticeFrom(location.state));

  return notice ? <Notice className="mb-6">{notice}</Notice> : null;
}
