import type { QueryClient } from '@tanstack/react-query';

/**
 * The keys the cached server state sits under, and what a booking write refreshes
 * (`specs/06-frontend-app.md`, "Query keys", "Invalidation" and "Cache rules").
 *
 * Each list is cached under a root of its own, so a write can aim at every entry beneath one. The
 * plain upcoming list and every search both sit under the events root, which is what makes a
 * refresh of the event lists one statement however many filters a visitor has tried. The keys are
 * stated here, beside the hooks that are the only place the cache is touched ("Data layer" 4), so
 * no read, write or screen names one itself.
 */

/**
 * Every event list the app reads, under one root: the plain upcoming list of `specs/03`, and each
 * search of `specs/04`, keyed beside this root by the filters it was made with.
 *
 * One root is what lets a write refresh whichever list a visitor is looking at — a filtered one as
 * much as an unfiltered one — without the write having to know which it is ("Cache rules" 4).
 */
export const EVENT_LISTS_KEY = ['events'] as const;

/** The caller's own bookings, as My Bookings reads them ("Query keys", "My Bookings" 1). */
export const MY_BOOKINGS_KEY = ['bookings'] as const;

/**
 * What a booking write refreshes once the API has accepted it: the event lists, whose cards show
 * the seats it took or returned, and the caller's own bookings, which it added to or rewrote
 * ("Invalidation").
 *
 * One statement serves every write that moves both lists, because all three of them move exactly
 * these two: booking tickets refreshes the event lists and my bookings, cancelling a booking
 * refreshes my bookings and the event lists, since a cancellation gives its tickets back to the
 * event (`specs/05`, "Cancellation" 3), and cancelling an event refreshes both as well, because the
 * cascade cancels the bookings that event had sold (`specs/05`, "Event cancellation"). No seat
 * count is ever adjusted locally ("Cache rules" 2): a card learns the new number by reading it
 * again rather than from a number this client worked out.
 *
 * It is called from `onSuccess` alone, and answers with nothing: a write the API refused changed
 * nothing it did not cause (business rule 8), so a refusal refreshes neither list, and a success
 * settles the mutation as it did before rather than making it wait for the refetch.
 */
export function refreshEventListsAndBookings(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: EVENT_LISTS_KEY });
  void queryClient.invalidateQueries({ queryKey: MY_BOOKINGS_KEY });
}

/**
 * What a write that changes the events themselves refreshes: the event lists alone ("Invalidation").
 *
 * Creating an event adds one to them, updating one changes what a card states, and adding seats
 * raises the counters a card shows — none of the three touches the caller's own bookings, so none
 * of them marks that list stale.
 *
 * Like the pair above, it is called from `onSuccess` alone and answers with nothing, so a refused
 * write refreshes nothing and a success does not wait for the refetch.
 */
export function refreshEventLists(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: EVENT_LISTS_KEY });
}
