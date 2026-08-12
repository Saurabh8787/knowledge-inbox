import { ValidationError } from "../utils/errors.js";

/**
 * Returns middleware that validates req.body against a Zod schema,
 * replacing req.body with the parsed (typed, trimmed, defaulted) result.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ValidationError("Request body failed validation", details));
    }
    req.body = result.data;
    next();
  };
}
