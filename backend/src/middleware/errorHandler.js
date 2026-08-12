import { AppError } from "../utils/errors.js";

/**
 * Wrap an async route handler so rejected promises reach the error
 * middleware instead of crashing the process / hanging the request.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const isAppError = err instanceof AppError;
  const status = isAppError ? err.status : 500;
  const code = isAppError ? err.code : "internal_error";

  req.log?.error(
    { err, status, code },
    isAppError ? "Handled request error" : "Unexpected error"
  );

  res.status(status).json({
    error: {
      code,
      message: isAppError ? err.message : "Something went wrong on our end.",
      ...(isAppError && err.details ? { details: err.details } : {}),
    },
  });
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: { code: "not_found", message: `No route for ${req.method} ${req.path}` },
  });
}
