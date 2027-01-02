# Product requirements: mediateka-api

## Product

A REST API to keep a personal list of books, movies, series and games. It is a learning project with fictional data. It runs only locally and has no frontend.

## Users

Each user is one person who keeps their own list. Users do not see each other's items. There are no roles.

## Main features

- Register, log in, log out and get the current user.
- Add, read, change and delete items in the user's own list.
- List items in pages, with optional filters by type and status and optional sorting by rating, title, completion date or type.

An item has a title, a type (`book`, `movie`, `series`, `game`), a status (`planned`, `in_progress`, `completed`), a rating and a completion date.

## Business rules

### Confirmed by the product owner

- A user can access only their own items.
- A rating is an integer from 1 to 5. Only completed items have a rating.
- The list can be sorted by rating, highest or lowest first. In both directions, items without a rating come last, and items with the same rating are ordered by creation date, newest first.
- The list can be sorted by title, completion date or type, in both directions. Items with the same value are ordered by creation date, newest first.
- Sorting by title is alphabetical, for Latin and Cyrillic, and letter case does not matter. Numbers compare by value. Titles that start with a symbol come last in both directions. The full title order is in `specs/sort-by-other-fields.md`.
- When the list is sorted by completion date, items without a completion date come last in both directions.
- When the list is sorted by type, the order is alphabetical by the English value: `book`, `game`, `movie`, `series`, or the reverse.

### Current behavior in the code

The product owner has not confirmed these rules. Some of them are also open questions below.

Items:

- A title has 1 to 100 characters, without spaces at the start and end.
- The default status is `planned`. Any status can change to any other status.
- A completed item can have no rating.
- A rating sent for an item that is not completed is an error.
- When an item becomes completed, the server sets the completion date to the current time. The user cannot set it.
- When a completed item changes and stays completed, it keeps its completion date.
- When an item is no longer completed, its rating and completion date are deleted.
- Another user's item gives the same "not found" response as an item that does not exist.
- Duplicate items are allowed.
- Deletion is permanent.

List:

- Without sorting, the newest items come first, by creation date.
- A page has 20 items by default and 100 at most.

Accounts:

- An email belongs to one account only. Letter case does not matter.
- A password has at least 8 characters.
- A session lasts 7 days from login or registration, and use does not extend it.
- A user can have several sessions. Logout ends only the current one.

## Open questions

1. Is a frontend planned?
2. Which feature comes after the tasks in `ROADMAP.md`: search, statistics or something else?
3. Can a user set or correct the completion date, for example for a book they finished last year?
4. Can a user remove the rating of a completed item?
5. Must the completion date be deleted when an item is no longer completed?
6. Are duplicate items (same title and type) allowed?
7. Are more statuses (for example, "dropped") or fields (author, year, notes, seasons) necessary?
8. Is permanent deletion correct, or must a user be able to restore an item?
9. Can the API response format change?
10. Must an unknown query parameter give a 400 error?
11. Do API messages stay in English?
12. Which checks must pass before a change is complete?
13. Are there other product rules that the code does not show?
