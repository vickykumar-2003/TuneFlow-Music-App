import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import User from '../models/User.js';
import { ApiError } from './errorMiddleware.js';

/**
 * Verifies the Bearer JWT token and attaches the authenticated User to `req.user`.
 */
export async function protect(req, _res, next) {
  try {
    if (!isDbConnected()) {
      return next(new ApiError(503, 'Database unavailable. Cannot authenticate right now.'));
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new ApiError(401, 'Authentication token is missing.'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return next(new ApiError(401, 'Session expired or invalid token. Please sign in again.'));
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return next(new ApiError(401, 'User account no longer exists.'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
