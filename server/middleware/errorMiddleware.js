import { env } from '../config/env.js';

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  // Handle malformed JSON request bodies cleanly
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON request body.' });
  }

  // Handle Mongoose validation / cast errors cleanly
  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: 'Validation failed.', details });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier format.' });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ message: `An account or record with that ${field} already exists.` });
  }

  const status = err?.status || err?.statusCode || 500;
  const message =
    status >= 500 && env.isProduction
      ? 'Internal server error'
      : err?.message || 'Internal server error';

  if (status >= 500) {
    console.error('[TuneFlow API Error]', err);
  }

  return res.status(status).json({
    message,
    ...(err?.details ? { details: err.details } : {}),
  });
}
