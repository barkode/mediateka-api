# Filter by type

Spec for the "filter the list by type" task in `ROADMAP.md`.

## Goal

A user can narrow their own list to one type of item: only books, only movies, only series or only games.

## Done when

- `GET /media?type=<type>` returns only the user's items of that type. The type is one of `book`, `movie`, `series`, `game`.
- Without `type`, the list contains items of all types, as before.
- `type` and `status` work together: `GET /media?type=book&status=completed` returns only completed books.
- The filters apply first, then the whole filtered list is sorted, then it is divided into pages.
- The filter does not change the order: with `sort`, the filtered list follows the rating order; without it, the newest items come first, by creation date.
- `totalItems` and `totalPages` count only the filtered items.
- An invalid `type` gives a 400 error that says what is wrong.

## Edge cases

- These are all invalid: an unknown type (`type=comic`), an empty value (`type=`), a different letter case (`type=BOOK`), and `type` that appears more than once, even with the same value.
- When no item matches, the response is 200 with an empty `items`, and `totalItems` and `totalPages` are 0.
- When `page` is after the last page of the filtered list, the response is 200 with an empty `items` and the real totals, the same as without the filter.

## Out of scope

- A choice of several types in one request.
- Exclusion of a type, for example, everything except games.
- The number of items of each type.
- Changes to the response format.
- Sorting by type and a filter by rating: separate `ROADMAP.md` tasks.
- A 400 error for unknown query parameters: open question 10 in `PRD.md`. They stay ignored.

## Open questions

None.
