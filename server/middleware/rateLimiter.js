import rateLimit from 'express-rate-limit';

/**
 * General API rate limiter to protect music discovery and playlist endpoints.
 */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many requests from this IP. Please slow down and try again shortly.',
  },
});

/**
 * Stricter rate limiter for login and registration endpoints.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});
