# API documentation

Spec for the "API documentation" task in `ROADMAP.md`.

## Goal

A person with a browser can see everything the API does now and try it on the same page, first of all as the demo user.

## Done when

Page:

- `/docs` opens the Swagger UI page, in its standard design, without login.
- The page works without internet access.
- The login example on the page already contains the demo user's email and password.
- On the page, a person can log in as the demo user and then send a request to a protected endpoint successfully.
- `README.md` says where to open the page and how to log in there as the demo user.

Description:

- All 9 existing endpoints are described: 4 in `/auth` and 5 in `/media`. `/docs` is a page, not an endpoint, so it is not described.
- The text is in English.
- Every rule matches what the API does now. This includes rules that `PRD.md` lists as unconfirmed or as open questions; they have no "not confirmed" mark.
- Each endpoint shows every error response it can return, with an example body:
  - 400: validation error, with `message` and `errors`.
  - 401: no session or an expired session; for login, a wrong email or password.
  - 404: item not found.
  - 409: email already taken, registration only.
  - 413: body too large, on every endpoint that accepts a body.
  - 415: unsupported charset or content encoding of the body, on every endpoint that accepts a body.
  - 500: internal server error, on every endpoint.
- The introduction warns that requests from the page change the real development database and that deletion is permanent.

Staying up to date:

- `npm test` fails when an endpoint exists in the code but not in the description, or in the description but not in the code.
- `CLAUDE.md` has the rule that a change to an endpoint includes the change to its description.

## Edge cases

- If the description file is missing or invalid, the whole API fails to start. Invalid means that it is not YAML, or that it has no `openapi` or `paths`. `npm test` checks the full OpenAPI format.
- A protected request sent from the page without a session gets the API's normal 401 response.
- `DELETE` works from the page like any other request and removes the item permanently.
- The 404 description says that another user's item gives the same response as an item that does not exist.
- The list description says that an unknown query parameter is ignored: `GET /media?author=Tolkien` returns the same list as `GET /media`.
- The update description says that `rating: null` gives a 400 error, so a client cannot remove only the rating.
- The update description says that an item that is no longer completed loses its rating and completion date.
- The tests see only endpoints that are registered as routes. An endpoint added with `app.use(path, handler)` passes unnoticed.
- A difference in fields, limits or error texts passes the tests. Only the `CLAUDE.md` rule covers it.

## Out of scope

- Changes to the behavior of existing endpoints. The 400 response for a malformed URL escape, such as `GET /media/%ZZ`, is a separate `ROADMAP.md` task; the description includes its result.
- Sorting by rating and the filter by type: each is described together with its own `ROADMAP.md` task.
- API versions, client generation and publishing the documentation on the internet.
- A custom page design.
- A separate address for the raw OpenAPI description: the server offers only the page.

## Open questions

None.
