import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { z } from "zod";

export const OPENAPI_PATH = fileURLToPath(
  new URL("../../docs/openapi.yaml", import.meta.url),
);

// Only the main parts. The tests check the full OpenAPI format.
const openApiDocumentSchema = z.looseObject({
  openapi: z.string().min(1),
  paths: z.record(z.string(), z.looseObject({})),
});

export type OpenApiDocument = z.infer<typeof openApiDocumentSchema>;

export function loadOpenApiDocument(path: string): OpenApiDocument {
  try {
    return openApiDocumentSchema.parse(parse(readFileSync(path, "utf8")));
  } catch (error) {
    throw new Error(`Cannot load the OpenAPI description from ${path}`, {
      cause: error,
    });
  }
}
