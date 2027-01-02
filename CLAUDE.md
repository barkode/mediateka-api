# mediateka-api

REST API for personal lists of books, movies, series and games. It runs only locally.

## Docs

- `PRD.md`: product scope, business rules and open product questions. Read it before you add or change a feature, an endpoint, a validation limit or a data field. If the task depends on an open question there, ask the user.
- `ROADMAP.md`: read it when you choose, start or finish a task from the roadmap.
- `specs/`: one spec per feature. Read the spec of a feature before you plan, implement, test or change that feature.
- `docs/openapi.yaml`: the OpenAPI description of the API, shown at `/docs`. Update it in the same change when you add, change or remove an endpoint, including its fields, limits, behavior and error responses.

## Checks

Run all three after a change:

```sh
npm run lint
npm run typecheck
npm run format:check
```

`format:check` also covers Markdown files.

## Reuse before you write new code

Helpers:

- `validate({ body, query, params })` in `src/middleware/validate.ts`: all request validation, in the router. Read the parsed body from `req.body`, and the parsed query and params from `res.locals.query` and `res.locals.params`.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts`: protect a route, then get the typed current user in the controller.
- `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in `src/middleware/authenticate.ts`: all session cookie access.
- `findUserBySessionToken` in `src/auth/auth.service.ts`: session lookup, including expiry.
- `hashToken` in `src/helpers/hash-token.ts`: the database stores only the hash of a session token.
- `applyCompletionRule(current, changes, now)` in `src/media/completion-rule.ts`: the only place that decides `status`, `rating` and `completedAt`. Every service write to these fields goes through it.
- `sortByTitle(items, direction)` in `src/media/title-order.ts`: the only place that defines the title order. SQLite cannot sort by it.
- `mediaSelect` in `src/media/media.service.ts`: the public fields of a media item. Use it in every query that returns an item.
- `createError(status, message)` from `http-errors`: throw it in services. `src/middleware/error-handler.ts` turns it, any `ZodError`, and the `URIError` that Express throws for a malformed escape in a path parameter, into the JSON response.

Zod schemas (derive input types with `z.infer`):

- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `mediaSortSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`. The title rule is the private `titleSchema` in the same file.
- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`. The email rule is the private `emailSchema` in the same file.
- `src/config/env.ts`: add new environment variables to `envSchema` and read them from `env`.

## Pitfalls

- `npm run db:reset` erases all data in the development database. Run it only when the user asks.
- `npm test` deletes and recreates `test.db`. It does not touch `dev.db`.
- Every media query must filter by `userId`. Another user's item gives 404, the same as a missing item.
- Body schemas are strict, but `listMediaQuerySchema` is not: an unknown query parameter is ignored without an error. For example, `GET /media?author=Tolkien` returns the same list as `GET /media`.
- `updateMediaSchema` rejects `rating: null`, so a client cannot remove only the rating.
- SQLite does not enforce the rating range, the title length or the enum values. Code that writes through Prisma directly, such as `prisma/seed.ts`, must follow the rules itself.
- Node runs the `.ts` files directly, without a build. Use `.ts` in relative imports, and only erasable TypeScript syntax: union types or `as const` objects, not `enum` or parameter properties.
- `generated/prisma` is generated from `prisma/schema.prisma`. Change the schema, not the generated files.
