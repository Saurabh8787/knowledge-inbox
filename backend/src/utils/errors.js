/**
 * Base class for errors that should be surfaced to the API client with a
 * specific HTTP status and a stable machine-readable code. Anything that
 * is NOT an AppError is treated as an unexpected 500 by the error handler.
 */
export class AppError extends Error {
  constructor(message, { status = 500, code = "internal_error", details } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message, details) {
    super(message, { status: 400, code: "validation_error", details });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, { status: 404, code: "not_found" });
  }
}

export class UpstreamError extends AppError {
  // Errors from Gemini, URL fetches, etc. — not the caller's fault, but not
  // a bug in this service either. 502 signals "we tried, the dependency failed".
  constructor(message, details) {
    super(message, { status: 502, code: "upstream_error", details });
  }
}
