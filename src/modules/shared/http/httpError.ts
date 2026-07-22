export type HttpErrorDetails =
  | Record<string, unknown>
  | unknown[]
  | string
  | number
  | boolean
  | null;

export interface HttpErrorOptions {
  code?: string;
  details?: HttpErrorDetails;
  cause?: unknown;
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: HttpErrorDetails;

  constructor(
    status: number,
    message: string,
    options: HttpErrorOptions = {},
  ) {
    super(message, {
      cause: options.cause,
    });

    this.name = "HttpError";
    this.status = status;
    this.code =
      options.code ?? "HTTP_ERROR";
    this.details = options.details;

    Object.setPrototypeOf(
      this,
      new.target.prototype,
    );
  }
}

export class BadRequestError extends HttpError {
  constructor(
    message = "The request is invalid.",
    options: HttpErrorOptions = {},
  ) {
    super(400, message, {
      code:
        options.code ??
        "BAD_REQUEST",
      details: options.details,
      cause: options.cause,
    });

    this.name = "BadRequestError";
  }
}

export class ValidationError extends HttpError {
  constructor(
    message = "Validation failed.",
    options: HttpErrorOptions = {},
  ) {
    super(400, message, {
      code:
        options.code ??
        "VALIDATION_ERROR",
      details: options.details,
      cause: options.cause,
    });

    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends HttpError {
  constructor(
    message = "Authentication is required.",
    options: HttpErrorOptions = {},
  ) {
    super(401, message, {
      code:
        options.code ??
        "UNAUTHORIZED",
      details: options.details,
      cause: options.cause,
    });

    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends HttpError {
  constructor(
    message =
      "You are not permitted to perform this action.",
    options: HttpErrorOptions = {},
  ) {
    super(403, message, {
      code:
        options.code ??
        "FORBIDDEN",
      details: options.details,
      cause: options.cause,
    });

    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends HttpError {
  constructor(
    message =
      "The requested record was not found.",
    options: HttpErrorOptions = {},
  ) {
    super(404, message, {
      code:
        options.code ??
        "NOT_FOUND",
      details: options.details,
      cause: options.cause,
    });

    this.name = "NotFoundError";
  }
}

export class ConflictError extends HttpError {
  constructor(
    message =
      "The request conflicts with the current record state.",
    options: HttpErrorOptions = {},
  ) {
    super(409, message, {
      code:
        options.code ??
        "CONFLICT",
      details: options.details,
      cause: options.cause,
    });

    this.name = "ConflictError";
  }
}

export class UnprocessableEntityError extends HttpError {
  constructor(
    message =
      "The request could not be processed.",
    options: HttpErrorOptions = {},
  ) {
    super(422, message, {
      code:
        options.code ??
        "UNPROCESSABLE_ENTITY",
      details: options.details,
      cause: options.cause,
    });

    this.name =
      "UnprocessableEntityError";
  }
}

export function isHttpError(
  error: unknown,
): error is HttpError {
  return error instanceof HttpError;
}