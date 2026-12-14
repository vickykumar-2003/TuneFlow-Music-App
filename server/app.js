import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { buildCorsOptions, env } from './config/env.js';
import { isDbConnected } from './config/db.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { getProviderStatuses } from './services/musicProviderService.js';
import songRoutes from './routes/songRoutes.js';
import authRoutes from './routes/authRoutes.js';
import playlistRoutes from './routes/playlistRoutes.js';
import favouriteRoutes from './routes/favouriteRoutes.js';
import historyRoutes from './routes/historyRoutes.js';

const app = express();

// Trust reverse proxy headers (Render, Nginx, etc.) for accurate rate limiting
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS allowlist
app.use(cors(buildCorsOptions()));

// Bounded request body parsing
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Global API rate limiter
app.use('/api', apiLimiter);

// Health & service status endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'tuneflow-api',
    environment: env.nodeEnv,
    database: isDbConnected() ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
    providers: getProviderStatuses(),
  });
});

// Feature routes
app.use('/api/auth', authRoutes);
app.use('/api/songs', songRoutes);
app.use('/api/playlists', playlistRoutes);
app.use('/api/favourites', favouriteRoutes);
app.use('/api/history', historyRoutes);

// 404 & centralized error handlers
app.use('/api', notFoundHandler);
app.use(errorHandler);

export default app;
