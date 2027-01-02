# Sort by other fields

Spec for the "sort the list by other fields: title, completion date, type" task in `ROADMAP.md`.

An _undated_ item is an item without a completion date: every item that is not completed.

## Goal

A user can order their own list by title, by completion date or by type, to find an item by name, see what they finished last or first, or see items of one type together.

## Done when

- `GET /media` with `sort` orders the user's list by title, by completion date or by type. The new values are `title_asc`, `title_desc`, `completed_at_asc`, `completed_at_desc`, `type_asc` and `type_desc`.
- `title_asc` follows the title order below. `title_desc` follows its reverse, except that titles that start with a symbol stay last.
- `completed_at_desc` puts the latest completion first, `completed_at_asc` the earliest. It compares the exact time, not only the day.
- In both directions of sorting by completion date, undated items come after all dated items.
- `type_asc` follows the alphabetical order of the English values: `book`, `game`, `movie`, `series`. `type_desc` is `series`, `movie`, `game`, `book`.
- For every field and in both directions, items with an equal sort value are ordered by creation date, newest first. Undated items follow the same order among themselves.
- Without `sort`, the list keeps its current order: newest first, by creation date.
- Sorting by rating works as before.
- The filters apply first, then the whole filtered list is sorted, then it is divided into pages.
- Sorting changes only the order: the list contains the same items, and the total count is the same, as without sorting.
- An invalid `sort` gives a 400 error that says what is wrong.

### Title order

_Table order_ is the order of characters in the Unicode table, which is also their order in UTF-8.

Titles go in these groups, by their first character:

1. Digits: `1984`.
2. Letters: Latin, then Cyrillic: `Fargo`, `Віднесені привидами`. Other scripts take their place in table order: Greek between Latin and Cyrillic, Japanese after Cyrillic.
3. Symbols: punctuation marks, other symbols and emoji, such as `#Alive`. This group is last in both directions.

Inside the groups:

- Letters follow the alphabet. Ukrainian letters follow the Ukrainian alphabet: `ґ` comes after `г`, `і` after `и`.
- Cyrillic letters that are not in the Ukrainian alphabet take their place in table order among the Ukrainian letters: `ы` and `э` between `щ` and `ю`, `ё` and `ў` after `я`.
- Letter case does not matter, in Latin and in Cyrillic: `arrival`, `Dune`, `Fargo`.
- A letter with a diacritic stands next to its base letter: `Amélie` is near `Amelia`, not after `Z`. Titles that differ only in diacritics follow table order: `Amelie`, `Amélie`.
- Numbers compare by value: `Portal 2`, `Portal 10`. A number can be a decimal: `2.5` is between `2` and `3`. Only the digits 0-9 form numbers: other numerals, such as `½`, `³` and `７`, are ordered as letters in table order.
- Symbols inside a title have no effect, except the point in a decimal number: `C`, `C++` and `C#` are equal. Every apostrophe is a symbol, including the Ukrainian `ʼ` (U+02BC). This also applies between digits: `1,000` is 1000.
- Spaces count. A space comes before digits and letters: `Portal`, `Portal 2`, `Portals`.
- The title is compared as written, including a leading article: `The Hobbit` is under T.
- Titles that start with a symbol are ordered by the rest of the title, without the leading symbols: `[Alive]`, `#Zoo`. `title_desc` reverses this order inside the group: `#Zoo`, `[Alive]`. Titles that contain only symbols come first in the group, in table order; `title_desc` reverses this too.

## Edge cases

- These are all invalid: an unknown field, an unknown direction, a field without a direction (`sort=title`), an empty value, a different letter case (`sort=TITLE_ASC`), and `sort` that appears more than once.
- Titles that differ only in letter case (`Dune` and `dune`), in symbols inside the title (`Spider-Man` and `SpiderMan`) or in leading zeros of a number (`7` and `007`) are equal, so the newest comes first.
- Sorting by type together with a filter by one type is valid. All items are equal, so the list is newest first in both directions.
- When the status filter leaves only items that are not completed, all of them are undated, so the list sorted by completion date is newest first in both directions.
- An item that is no longer completed loses its completion date, so it moves to the undated items.

## Out of scope

- A choice of direction for the default order by creation date: a separate `ROADMAP.md` task.
- Sorting by several fields at the same time: a separate `ROADMAP.md` task.
- A filter by rating: a separate `ROADMAP.md` task.
- Sorting by status or by update date.
- Setting or correcting the completion date: open question 3 in `PRD.md`.
- A 400 error for unknown query parameters: open question 10 in `PRD.md`. They stay ignored.
- Changes to the response format.

## Open questions

None.
