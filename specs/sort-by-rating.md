# Sort by rating

Spec for the "sort the list by rating" task in `ROADMAP.md`.

An _unrated_ item is an item without a rating: every item that is not completed, and a completed item that the user did not rate.

## Goal

A user can order their own list by rating, to see first what they liked most or what they liked least.

## Done when

- `GET /media?sort=rating_desc` returns the user's list from the highest rating to the lowest.
- `GET /media?sort=rating_asc` returns the user's list from the lowest rating to the highest.
- In both directions, unrated items come after all rated items.
- In both directions, items with the same rating are ordered by creation date, newest first. Unrated items follow the same order among themselves.
- Without `sort`, the list keeps its current order: newest first, by creation date.
- Sorting works together with the status filter and pages: the filter applies first, then the whole filtered list is sorted, then it is divided into pages.
- Sorting changes only the order: the list contains the same items, and the total count is the same, as without sorting.
- An invalid `sort` gives a 400 error that says what is wrong.

## Edge cases

- These are all invalid: an unknown field, an unknown direction, no direction (`sort=rating`), an empty value, and `sort` that appears more than once.
- The value is case-sensitive, the same as in the status filter: `sort=RATING_DESC` is invalid.
- When the status filter leaves only items that are not completed, all of them are unrated, so the sorted list is newest first in both directions.
- When no item in the list is rated, the sorted list is newest first in both directions.
- An item that is no longer completed loses its rating, so it moves to the unrated items.

## Out of scope

- Sorting by other fields: title, completion date, type.
- A choice of direction for the default order by creation date.
- Sorting by several fields at the same time.
- A filter by rating.
- A filter by type: a separate `ROADMAP.md` task.
- A 400 error for unknown query parameters: open question 10 in `PRD.md`. They stay ignored.
- Changes to the response format.

## Open questions

None.
