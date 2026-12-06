export interface FieldError {
  field?: string;
  message: string;
}

export default class AppError extends Error {
  readonly statusCode: number;
  readonly errors?: FieldError[];

  constructor(message: string, statusCode = 500, errors?: FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}
