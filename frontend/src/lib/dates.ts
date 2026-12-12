import { APP_LOCALE } from './locale';

/**
 * How the app writes an event's start (`specs/06-frontend-app.md`, "Dashboard and search" 5 and
 * business rule 4).
 *
 * The format is the app's; the zone is the viewer's, which is why the formatter names no zone of its
 * own: an instant is written where it is being read, and the hour it lands on is a fact about the
 * reader rather than about the event. Writing the date is all this does — whether an event has
 * started is read from the instant itself, never from the words.
 */
const EVENT_START = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** One start instant, written in the viewer's own zone. */
export function formatEventStart(instant: string): string {
  return EVENT_START.format(new Date(instant));
}
