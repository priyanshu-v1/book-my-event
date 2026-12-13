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

/**
 * The moment a `datetime-local` control holds for an instant: the viewer's own zone, to the minute,
 * which is the precision that control keeps (`specs/06-frontend-app.md`, "Admin screens" 2).
 *
 * It is the inverse of `instantOf` below, and it is what fills an edit form's start field from the
 * event it edits — the event carries an instant, while the control holds the moment a reader would
 * have written down. The parts are read from the local getters rather than from the ISO string,
 * because a string would spell the moment in UTC and the control would then show a time the reader
 * never picked.
 */
export function localMomentOf(instant: string): string {
  const moment = new Date(instant);
  const day = [moment.getFullYear(), moment.getMonth() + 1, moment.getDate()];
  const time = [moment.getHours(), moment.getMinutes()];

  return `${day.map(twoDigits).join('-')}T${time.map(twoDigits).join(':')}`;
}

/**
 * The instant the moment a `datetime-local` control holds names, which is what a form sends.
 *
 * The control spells a local moment (`2027-02-15T19:30`), and `specs/03` reads a UTC instant, so
 * the moment is parsed as the viewer's own — which is how the platform reads a date-time with no
 * offset — and written back as the instant it names.
 */
export function instantOf(moment: string): string {
  return new Date(moment).toISOString();
}

/** One part of a moment, written as a control spells it: two digits, a leading zero included. */
function twoDigits(part: number): string {
  return String(part).padStart(2, '0');
}
