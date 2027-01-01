import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { OPENAPI_PATH, loadOpenApiDocument } from "./openapi.ts";

export const docsRouter = Router();

docsRouter.use(
  swaggerUi.serve,
  swaggerUi.setup(loadOpenApiDocument(OPENAPI_PATH), {
    // Without this, Swagger UI can call an online validator.
    swaggerOptions: { validatorUrl: null },
  }),
);
