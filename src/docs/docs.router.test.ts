import { Validator } from "@seriousme/openapi-schema-validator";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { OPENAPI_PATH, loadOpenApiDocument } from "./openapi.ts";

const HTTP_METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];

// Express has `listRoutes()`, but its types do not include it yet.
type RouteLister = {
  listRoutes(): {
    path: unknown;
    methods?: string[];
    router?: RouteLister;
  }[];
};

// The Swagger UI page has no routes, only middleware, so it is not listed.
function listCodeEndpoints(lister: RouteLister, prefix = ""): string[] {
  return lister.listRoutes().flatMap(({ path, methods = [], router }) => {
    const fullPath = path === "/" ? prefix : prefix + String(path);
    if (router !== undefined) {
      return listCodeEndpoints(router, fullPath);
    }
    const describedPath = fullPath.replace(/:(\w+)/g, "{$1}") || "/";
    return (
      methods
        // Express adds HEAD to every GET route.
        .filter((method) => method !== "HEAD" || !methods.includes("GET"))
        .map((method) => `${method.toLowerCase()} ${describedPath}`)
    );
  });
}

function listDescribedEndpoints(): string[] {
  const { paths } = loadOpenApiDocument(OPENAPI_PATH);
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => HTTP_METHODS.includes(key))
      .map((method) => `${method} ${path}`),
  );
}

describe("GET /docs", () => {
  it("opens the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs/");

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain("swagger-ui");
  });
});

describe("docs/openapi.yaml", () => {
  it("describes the same endpoints as the code", () => {
    const router = app.router as unknown as RouteLister;

    expect(listDescribedEndpoints().sort()).toEqual(
      listCodeEndpoints(router).sort(),
    );
  });

  it("is a valid OpenAPI description", async () => {
    const result = await new Validator().validate(
      loadOpenApiDocument(OPENAPI_PATH),
    );

    expect(result).toEqual({ valid: true });
  });
});
