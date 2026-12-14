import { ApiError } from './errorMiddleware.js';

/**
 * Normalizes and bounds pagination query params (`page`, `limit`).
 */
export function sanitizePagination(req, _res, next) {
  if (req.query.page !== undefined) {
    const page = Number(req.query.page);
    if (!Number.isInteger(page) || page < 1 || page > 100) {
      return next(new ApiError(400, 'Query parameter "page" must be an integer between 1 and 100.'));
    }
    req.query.page = page;
  }

  if (req.query.limit !== undefined) {
    const limit = Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
      return next(new ApiError(400, 'Query parameter "limit" must be an integer between 1 and 30.'));
    }
    req.query.limit = limit;
  }

  if (req.query.q !== undefined && String(req.query.q).length > 100) {
    return next(new ApiError(400, 'Search query cannot exceed 100 characters.'));
  }

  return next();
}

/**
 * Factory middleware that validates required non-empty body fields.
 */
export function requireBodyFields(fields = []) {
  return (req, _res, next) => {
    const missing = fields.filter((field) => {
      const val = req.body?.[field];
      return val === undefined || val === null || String(val).trim() === '';
    });

    if (missing.length > 0) {
      return next(
        new ApiError(400, `Missing required field(s): ${missing.join(', ')}`)
      );
    }
    return next();
  };
}
