import { APP_LOCALE } from './locale';

/**
 * How the app writes an event's start, and how it reads a day the visitor picked
 * (`specs/06-frontend-app.md`, "Dashboard and search" 5 and business rule 4).
 *
 * The format is the app's; the zone is the viewer's, which is why the formatter names no zone of its
 * own: an instant is written where it is being read, and the hour it lands on is a fact about the
 * reader rather than about the event. Writing the date is all that does — whether an event has
 * started is read from the instant itself, never from the words.
 *
 * The filter bar's day is the same reading the other way round: `specs/04` bounds `startsAt` by
 * instant, so one calendar day becomes two — its local midnight, and its last millisecond, because a
 * bound that stopped at the next midnight would leave the day the visitor named outside its own
 * range. Both are built with the platform's own date arithmetic, so the day they describe is the
 * viewer's.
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

/** The first instant of the local calendar day a date control spelled `YYYY-MM-DD`. */
export function startOfLocalDay(day: string): string {
  return localDay(day).toISOString();
}

/** The last instant of that day, so a bound set to it holds everything the day contains. */
export function endOfLocalDay(day: string): string {
  const dayEnd = localDay(day);

  dayEnd.setHours(23, 59, 59, 999);

  return dayEnd.toISOString();
}

/** The instant a `YYYY-MM-DD` day begins, in the zone whoever is reading the page is in. */
function localDay(day: string): Date {
  const [year, month, date] = day.split('-').map((part) => Number(part));

  return new Date(year, month - 1, date);
}
