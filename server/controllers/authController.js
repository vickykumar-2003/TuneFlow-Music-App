import jwt from 'jsonwebtoken';
import { env, getJwtSecret } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import User from '../models/User.js';
import { ApiError } from '../middleware/errorMiddleware.js';

function signToken(userId) {
  return jwt.sign({ userId: String(userId) }, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
}

function formatUserResponse(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    likedSongsCount: Array.isArray(user.likedSongs) ? user.likedSongs.length : 0,
    playlistsCount: Array.isArray(user.playlists) ? user.playlists.length : 0,
    followedArtistsCount: Array.isArray(user.followedArtists) ? user.followedArtists.length : 0,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    if (!isDbConnected()) {
      return next(new ApiError(503, 'Database unavailable. Please connect MongoDB to register.'));
    }

    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2 || name.length > 80) {
      return next(new ApiError(400, 'Name must be between 2 and 80 characters.'));
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return next(new ApiError(400, 'Please enter a valid email address.'));
    }
    if (password.length < 6 || password.length > 128) {
      return next(new ApiError(400, 'Password must be between 6 and 128 characters.'));
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return next(new ApiError(409, 'An account with this email already exists.'));
    }

    const user = await User.create({ name, email, password });
    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    if (!isDbConnected()) {
      return next(new ApiError(503, 'Database unavailable. Please connect MongoDB to sign in.'));
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return next(new ApiError(400, 'Email and password are required.'));
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    const token = signToken(user._id);

    return res.json({
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    return res.json({
      user: formatUserResponse(req.user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const nextName = String(req.body.name || '').trim();
    if (nextName.length < 2 || nextName.length > 80) {
      return next(new ApiError(400, 'Name must be between 2 and 80 characters.'));
    }

    req.user.name = nextName;
    await req.user.save();

    return res.json({
      user: formatUserResponse(req.user),
    });
  } catch (err) {
    return next(err);
  }
}
