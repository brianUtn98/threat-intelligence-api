import * as OpenApiValidator from "express-openapi-validator";
import { swaggerSpec } from "../docs/swagger.js";

export const openApiValidatorMiddleware = OpenApiValidator.middleware({
    apiSpec: swaggerSpec as any,
    validateRequests: true,
    validateResponses: false,
    ignorePaths: /.*\/health$/,
});
