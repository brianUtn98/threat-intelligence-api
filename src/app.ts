import express, { Application, Router, Request, Response, NextFunction } from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger.js";
import { Server } from "http";
import { CloseCallback } from "./types/common.js";

type Middleware = (req: Request, res: Response, next: NextFunction) => void;
type ErrorMiddleware = (err: Error, req: Request, res: Response, next: NextFunction) => void;

export class App {
    private app: Application;
    private server!: Server;
    private router: Router;
    private host: string;
    private port: number;
    private rateLimitMiddleware?: Middleware;
    private validationMiddleware?: Middleware[];
    private errorMiddleware?: ErrorMiddleware;
    private middlewares: Middleware[] = [];

    constructor(host: string, port: number) {
        this.app = express();
        this.router = Router();
        this.host = host;
        this.port = port;
    }

    public routes(prefix: string, apiRoutes: Router) {
        this.router.use(prefix, apiRoutes);
    }

    public async start(): Promise<CloseCallback> {
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));

        if (this.rateLimitMiddleware) {
            this.app.use(this.rateLimitMiddleware);
        }

        this.app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
        this.app.get("/docs.json", (_req, res) => {
            res.setHeader("Content-Type", "application/json");
            res.send(swaggerSpec);
        });

        if (this.validationMiddleware) {
            for (const middleware of this.validationMiddleware) {
                this.router.use(middleware);
            }
        }

        this.app.use(this.router);

        for (const middleware of this.middlewares) {
            this.app.use(middleware);
        }

        if (this.errorMiddleware) {
            this.app.use(this.errorMiddleware);
        }

        this.server = this.app.listen(this.port, this.host, () => {
            console.log(`Server is running on http://${this.host}:${this.port}`);
            console.log(`Swagger docs available at http://${this.host}:${this.port}/docs`);
        });

        return () => {
            this.server.close((err) => {
                if (err) {
                    console.error(err);
                    throw err;
                }
            });
        };
    }

    public registerRateLimitMiddleware(rateLimitMiddleware: Middleware) {
        this.rateLimitMiddleware = rateLimitMiddleware;
    }

    public registerValidationMiddleware(validationMiddleware: Middleware[]) {
        this.validationMiddleware = validationMiddleware;
    }

    public registerMiddleware(middleware: Middleware) {
        this.middlewares.push(middleware);
    }

    public registerErrorHandler(errorMiddleware: ErrorMiddleware) {
        this.errorMiddleware = errorMiddleware;
    }
}
