import { Link, NavLink } from 'react-router-dom';

import { useAuth } from '../context/authContext';
import { cn } from '../lib/cn';
import { FOCUS_RING } from '../lib/focusRing';
import { PAGE_COLUMN } from '../lib/pageColumn';
import { Button } from './Button';

/** One entry in the header's navigation. */
interface DestinationProps {
  to: string;
  label: string;
  /** True for the root entry alone, which would otherwise read as current on every route. */
  end?: boolean;
}

/** The destinations every signed-in visitor may use. */
const DESTINATIONS: readonly DestinationProps[] = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/bookings', label: 'My bookings' },
];

/** The one destination only an administrator may use. */
const ADMIN_DESTINATION: DestinationProps = { to: '/admin/events', label: 'Admin events' };

/** The look of a navigation entry, marked as the current screen when it is the one being read. */
function destinationClasses({ isActive }: { isActive: boolean }): string {
  return cn(
    'rounded-field px-2 py-1',
    FOCUS_RING,
    isActive ? 'font-semibold text-primary' : 'text-ink-soft hover:text-ink',
  );
}

/** One navigation entry, which says itself whether it is the screen the visitor is on. */
function Destination({ to, label, end }: DestinationProps) {
  return (
    <NavLink to={to} end={end} className={destinationClasses}>
      {label}
    </NavLink>
  );
}

/**
 * The application header (`specs/06`, "Layout and navigation").
 *
 * The header carries the product name, the destinations and the session controls, so what it shows
 * is decided by who is signed in: the admin entry appears for an administrator alone, and a visitor
 * with no session has nothing to navigate with yet. Hiding an entry is a convenience rather than a
 * protection (`specs/06`, "Business rules" 7) — the route guards and the API keep anyone away from
 * what they may not use, while this decides only what is rendered. One wrapping header serves the
 * narrow viewport too, so there is no menu to open.
 */
export function AppHeader() {
  const { user, signOut } = useAuth();

  return (
    <header className="border-b border-line bg-surface">
      <div className={cn(PAGE_COLUMN, 'flex flex-wrap items-center gap-4 py-4')}>
        <Link to="/" className={cn('rounded-field text-heading font-semibold', FOCUS_RING)}>
          Book My Event
        </Link>
        {user ? (
          <>
            <nav aria-label="Main" className="flex flex-wrap items-center gap-4">
              {DESTINATIONS.map((destination) => (
                <Destination key={destination.to} {...destination} />
              ))}
              {user.role === 'ADMIN' ? <Destination {...ADMIN_DESTINATION} /> : null}
            </nav>
            <div className="ml-auto flex items-center gap-4">
              <span className="text-small text-ink-muted">{user.name}</span>
              <Button variant="ghost" onClick={signOut}>
                Sign out
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </header>
  );
}
