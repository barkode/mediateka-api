# Specification: API documentation

Requirements for the "API documentation" task in `ROADMAP.md`: an OpenAPI description in `docs/openapi.yaml` and a Swagger UI page.

## Page

- The page is at `/docs`. It opens without login.
- Requests sent from the page are real. A user can log in as the demo user and then call the protected endpoints.
- The example for `POST /auth/login` contains the demo user's email and password from `README.md`.
- The page works without internet access.
- The page has the standard Swagger UI design.

## Description

- It covers all 9 endpoints: 4 in `/auth` and 5 in `/media`.
- The text is in English.
- It describes what the code does now, including behavior that is still an open question in `PRD.md`, without a "not confirmed" mark. For example:
  - An unknown query parameter is ignored: `GET /media?type=book` returns items of all types.
  - `rating: null` gives a 400 error, so a client cannot remove only the rating.
  - When an item is no longer completed, its rating and completion date are deleted.
- The introduction warns that requests change the real development database, and that `DELETE` removes an item permanently.

## Errors

Each endpoint shows every error that it can return, with an example of the response body:

- 400: validation error, with `message` and `errors`.
- 401: no session or an expired session. For login: wrong email or password.
- 404: item not found. The description says that another user's item gives the same response.
- 409: the email is already taken (registration only).
- 413: the body is too large (endpoints with a body).
- 500: internal server error.

## Keeping the description up to date

- `npm test` fails when the endpoints in the code and in `docs/openapi.yaml` are not the same, in either direction.
- `CLAUDE.md` gets a rule: a change to an endpoint includes a change to the description.
- Fields, limits and error texts are not compared automatically. Only the rule covers them.

## Other files

- `README.md` gets a short section: where to open the page and how to log in as the demo user.

## Out of scope

- Changes to the behavior of the existing endpoints.
- Sorting by rating and the filter by type. They are separate tasks in `ROADMAP.md` and are described together with their code.
- API versions, client generation and publishing the documentation on the internet.
- A custom page design.
