# 04 — Event Search

**Status:** agreed · **Owns:** filtering events by name, venue, category, date range and price range.

## Purpose

Let a signed-in user narrow the event list to what they actually want to attend, extending the
unfiltered upcoming list from `specs/03-events.md`.

## Scope

**In:** `GET /api/events/search` with `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`,
`maxPrice`.
**Out:** fuzzy or relevance-ranked text search, saved searches, sorting options beyond earliest-first,
pagination (recorded as optional in `tasks.md`).

## Endpoint

| Method | Path | Access | Query parameters | Success | Failure |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/events/search` | user, admin | `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` | 200 `data.events` | 400 `VALIDATION_ERROR`, 401 `UNAUTHENTICATED` |

Every parameter is optional; sending none behaves like the plain upcoming list.

## Behaviour

1. Only `ACTIVE` events are ever returned — cancelled events are excluded unconditionally.
2. `name` and `venue` match partially and case-insensitively.
3. `category` matches one of the four categories exactly.
4. `dateFrom` and `dateTo` bound `startsAt`, inclusive at both ends.
5. `minPrice` and `maxPrice` bound `ticketPrice`, inclusive at both ends.
6. Different parameters combine with AND: an event must satisfy every filter that was supplied.
7. Results are ordered by `startsAt` ascending, consistent with the dashboard list.
8. When neither date bound is given, results are limited to events starting now or later, so ordinary
   browsing cannot drift into the past by accident.

## Business rules

1. An explicit date bound wins: supplying `dateFrom` in the past may surface past events. That is the
   reason this endpoint exists separately from `GET /api/events`.
2. An empty result is a success — 200 with an empty list, never an error.
3. Invalid input is rejected rather than silently ignored: an unknown category, a malformed date, a
   non-numeric price, `dateFrom` after `dateTo`, or `minPrice` greater than `maxPrice` → 400 with
   per-field details. Unknown query parameters are rejected too.
4. Search is read-only and requires authentication, like the rest of the event reads.

## Edge cases

- No parameters → the upcoming active list.
- A partial fragment such as "rock" matching "Rock Night Live", in any casing.
- Several filters combined where one excludes everything → empty list.
- `dateTo` alone set to a past instant → past events are returned, because the bound was explicit.
- `minPrice=0` → effectively no lower bound; `maxPrice=0` → empty list, since prices are positive.
- Zero matches → 200 with an empty list; the frontend shows an empty state, not an error.

## Considerations

Name and venue matching is deliberately simple case-insensitive substring matching. The dataset is
small, so a search index or fuzzy ranking would be complexity without value here (see the "no
unnecessary complexity" rule in `project-context.md`).

## Dependencies

- Reads the `Event` entity and reuses the same visibility rule as `specs/03-events.md`.
- Requires the authentication middleware from `specs/02-authentication.md`.
- The frontend search and filter controls map one-to-one onto these parameters.
