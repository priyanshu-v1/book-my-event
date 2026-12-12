/**
 * An instant read against the clock (`specs/06-frontend-app.md`, business rule 4).
 *
 * The client never decides that an event has started, and it compares an instant with the clock only
 * where the API's answer is already known: the boundary here is the API's own — at or after its
 * start instant an event has begun (`specs/05`, business rule 5) — so an event whose start date
 * equals the moment of the reading counts as started, exactly as a booking request for it would be
 * refused with `EVENT_ALREADY_STARTED`.
 *
 * Two surfaces read it, and both read it here rather than each holding a copy: a card disables its
 * booking control with this answer, and My Bookings withholds its cancel action with it, so neither
 * can come to disagree with the API about where the boundary is. The API stays the authority for
 * everything else — an event that starts between the page loading and the request is refused, and
 * the next refresh corrects what is on screen.
 */
export function hasStarted(instant: string): boolean {
  return new Date(instant).getTime() <= Date.now();
}
