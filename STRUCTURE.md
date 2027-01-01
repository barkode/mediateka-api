# Project structure

Solid arrows are runtime imports: `A --> B` means that A imports B. Dotted arrows are other relations. The diagram omits type-only imports, tests, npm packages and tooling config.

```mermaid
flowchart TD
  subgraph src["src/"]
    server["server.ts"]
    app["app.ts"]
    logger["logger.ts"]

    subgraph auth["auth/"]
      authRouter["auth.router.ts"]
      authController["auth.controller.ts"]
      authService["auth.service.ts"]
      authSchema["auth.schema.ts"]
    end

    subgraph media["media/"]
      mediaRouter["media.router.ts"]
      mediaController["media.controller.ts"]
      mediaService["media.service.ts"]
      mediaSchema["media.schema.ts"]
      completionRule["completion-rule.ts"]
    end

    subgraph docs["docs/"]
      docsRouter["docs.router.ts"]
      openapi["openapi.ts"]
    end

    subgraph middleware["middleware/"]
      authenticate["authenticate.ts"]
      validate["validate.ts"]
      notFound["not-found.ts"]
      errorHandler["error-handler.ts"]
    end

    subgraph helpers["helpers/"]
      hashToken["hash-token.ts"]
    end

    subgraph config["config/"]
      env["env.ts"]
    end

    subgraph db["db/"]
      prismaClient["prisma.ts"]
    end
  end

  subgraph prismaDir["prisma/"]
    prismaSchema["schema.prisma"]
    migrations["migrations/"]
    seed["seed.ts"]
  end

  openapiYaml["docs/openapi.yaml"]
  generated["generated/prisma/"]
  sqlite[("SQLite")]

  server --> app
  server --> logger
  server --> env
  app --> logger
  app --> authRouter
  app --> mediaRouter
  app --> docsRouter
  app --> notFound
  app --> errorHandler
  logger --> env

  authRouter --> authenticate
  authRouter --> validate
  authRouter --> authSchema
  authRouter --> authController
  authController --> authenticate
  authController --> authService
  authService --> hashToken
  authService --> prismaClient
  authService --> generated
  authenticate --> authService
  authenticate --> env

  mediaRouter --> authenticate
  mediaRouter --> validate
  mediaRouter --> mediaSchema
  mediaRouter --> mediaController
  mediaController --> authenticate
  mediaController --> mediaService
  mediaService --> completionRule
  mediaService --> prismaClient
  mediaService --> generated
  mediaSchema --> generated

  docsRouter --> openapi

  prismaClient --> env
  prismaClient --> generated
  seed --> generated

  openapi -. "reads at startup" .-> openapiYaml
  prismaSchema -. "prisma generate" .-> generated
  prismaClient -. "queries" .-> sqlite
  migrations -. "create tables" .-> sqlite
  seed -. "demo data" .-> sqlite
```
