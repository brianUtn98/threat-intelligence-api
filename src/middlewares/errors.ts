import { NextFunction, Request, Response } from "express";

export class HandledError extends Error {
    public status: number;
    constructor(message: string, status: number) {
        super(message);
        this.name = "HandledError";
        this.status = status;
    }
}

export class RequestError extends HandledError {
    constructor(message: string) {
        super(message, 400);
    }
}

interface OpenApiValidationError {
    status: number;
    errors: Array<{ path: string; message: string }>;
}

function isOpenApiValidationError(err: any): err is OpenApiValidationError {
    return err && typeof err.status === "number" && Array.isArray(err.errors);
}

export const errorMiddleware = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (isOpenApiValidationError(err)) {
        return res.status(err.status).json({
            error: "Validation failed",
            details: err.errors,
        });
    }

    if (err instanceof HandledError) {
        return res.status(err.status).json({
            error: err.message,
        });
    }

    console.error("Unhandled error:", err);
    return res.status(500).json({
        error: "Internal server error",
    });
}
