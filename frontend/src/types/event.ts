/**
 * The event contract `specs/03-events.md` defines, as the SPA reads it.
 *
 * `EventCategory` mirrors the `Category` enum of `specs/01-data-model.md` and `schema.prisma`, and
 * `EventStatus` mirrors the event's own status enum: each list is the single definition and the type
 * is derived from it, so the API answers exactly these values, in this casing, and the client never
 * invents a fifth category or a lower-case spelling of an existing one. Keying the category
 * treatment map by `EventCategory` is what makes a category the API answers without a treatment a
 * compile error rather than blank artwork.
 */
export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** The states an event can be in. Cancellation is terminal (`specs/03-events.md` rule 5). */
export const EVENT_STATUSES = ['ACTIVE', 'CANCELLED'] as const;

export type EventStatus = (typeof EVENT_STATUSES)[number];

/**
 * An event, as `data.event` and every entry of `data.events` report one (`specs/03`, `specs/04`).
 *
 * The fields are exactly the thirteen the API answers with, so the client reads the contract rather
 * than a subset of it: money arrives as a JSON number with two decimals (`specs/01-data-model.md`),
 * every timestamp is an ISO-8601 string (`specs/00`), and `cancelledAt` is null while the event is
 * active. `category` and `status` are typed as the enumerations above rather than as plain text,
 * because the API issues those exact values and nothing else.
 */
export interface Event {
  readonly id: string;
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: EventCategory;
  readonly startsAt: string;
  readonly ticketPrice: number;
  readonly totalSeats: number;
  readonly seatsAvailable: number;
  readonly status: EventStatus;
  readonly cancelledAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/**
 * The parameters `GET /api/events/search` reads (`specs/04-event-search.md`).
 *
 * The filter bar maps one field onto each of them, and the API names them again in the `details` of a
 * refusal, so one list gives the request its keys, the bar its field labels and `refusalOf` the
 * fields a refusal may mark.
 */
export const EVENT_SEARCH_PARAMETERS = [
  'name',
  'venue',
  'category',
  'dateFrom',
  'dateTo',
  'minPrice',
  'maxPrice',
] as const;

export type EventSearchParameter = (typeof EVENT_SEARCH_PARAMETERS)[number];

/**
 * The filters a search was asked with: only the parameters the visitor supplied, each in the spelling
 * the endpoint reads — a price bound as it was typed, and a day as the instant it bounds `startsAt`
 * with.
 */
export type EventSearchFilters = Partial<Record<EventSearchParameter, string>>;

/**
 * What `POST /api/events` accepts (`specs/03-events.md`, "Create"): the seven fields an event opens
 * with, each in the spelling that endpoint reads rather than the one a field holds — the category as
 * one of the four, the start as the instant it names, and the two amounts as numbers, since
 * `specs/03`'s request types are strict and would refuse the text of a control.
 */
export interface EventCreateBody {
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: EventCategory;
  readonly startsAt: string;
  readonly ticketPrice: number;
  readonly totalSeats: number;
}

/**
 * What `PUT /api/events/:id` accepts (`specs/03`, "Update"): the same fields minus the capacity,
 * because a capacity moves only through add seats (`specs/05`, "Adding seats") — so an update that
 * carried one would be a field the endpoint refuses.
 */
export type EventUpdateBody = Omit<EventCreateBody, 'totalSeats'>;
