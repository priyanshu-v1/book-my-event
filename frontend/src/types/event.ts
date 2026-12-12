/**
 * The event contract `specs/03-events.md` defines, as far as the SPA reads it today.
 *
 * `EventCategory` mirrors the `Category` enum of `specs/01-data-model.md` and `schema.prisma`: the
 * API answers exactly these four values, in this casing, so the client never invents a fifth one or
 * a lower-case spelling of an existing one. The list is the single definition, and the type is
 * derived from it, so a category treatment map keyed by `EventCategory` cannot silently omit one.
 *
 * The rest of the event contract — the `Event` object `GET /api/events` answers with — arrives with
 * the API client in the task that reads it.
 */
export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
