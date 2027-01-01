import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadOpenApiDocument } from "./openapi.ts";

describe("loadOpenApiDocument", () => {
  let dir = "";

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "mediateka-openapi-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true });
  });

  it("rejects a missing file", () => {
    expect(() => loadOpenApiDocument(join(dir, "missing.yaml"))).toThrow(
      "Cannot load the OpenAPI description",
    );
  });

  it.each([
    ["a file that is not YAML", "openapi: [3.1.0"],
    ["an empty file", ""],
    ["a file without paths", "openapi: 3.1.0"],
    ["a file without openapi", "paths: {}"],
  ])("rejects %s", (_name, content) => {
    const path = join(dir, "openapi.yaml");
    writeFileSync(path, content);

    expect(() => loadOpenApiDocument(path)).toThrow(
      "Cannot load the OpenAPI description",
    );
  });
});
