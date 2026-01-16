import { App } from "./app.js";
import { errorMiddleware } from "./middlewares/errors.js";
import { rateLimitMiddleware } from "./middlewares/rate-limit.js";
import { openApiValidatorMiddleware } from "./middlewares/validations.js";
import routes from "./routes/index.js";

const HOST = process.env.HOST || "0.0.0.0";
const PORT = parseInt(process.env.PORT || "3000", 10);

const app = new App(HOST, PORT);
app.registerRateLimitMiddleware(rateLimitMiddleware);
app.registerValidationMiddleware(openApiValidatorMiddleware);
app.routes("/api/v1", routes);
app.registerErrorHandler(errorMiddleware);
app.start().then((close) => {
    process.on("SIGINT", close);
    process.on("SIGTERM", close);
});