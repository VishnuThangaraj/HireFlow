import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import AppError, { type FieldError } from "../common/errors/AppError.js";

export type ValidationSource = "body" | "params" | "query";

export function validate(
  schema: ZodType,
  source: ValidationSource = "body",
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const errors: FieldError[] = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join(".") : undefined,
        message: issue.message,
      }));
      const message = errors[0]?.message || "Validation error";
      return next(new AppError(message, 400, errors));
    }

    try {
      Object.defineProperty(req, source, {
        value: result.data,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    } catch {
      req[source] = result.data;
    }

    next();
  };
}

export default validate;
