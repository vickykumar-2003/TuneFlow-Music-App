function parseAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS || process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jamendoClientId: process.env.JAMENDO_CLIENT_ID || '',
  allowedOrigins: parseAllowedOrigins(),
};

export function getJwtSecret() {
  if (!env.jwtSecret) {
    const err = new Error('Server authentication secret (JWT_SECRET) is not configured.');
    err.status = 500;
    throw err;
  }
  if (env.isProduction && env.jwtSecret === 'replace_with_a_long_random_secret') {
    const err = new Error('Unsafe placeholder JWT_SECRET cannot be used in production.');
    err.status = 500;
    throw err;
  }
  return env.jwtSecret;
}

export function validateProductionEnv() {
  if (!env.isProduction) return;
  if (!env.mongoUri) {
    console.warn('[TuneFlow Config] Warning: MONGO_URI is not set in production.');
  }
  // Validates JWT secret eagerly at startup in production
  getJwtSecret();
}

/**
 * Builds CORS options that whitelist configured client origins
 * while allowing non-browser requests (e.g. health probes or server-to-server checks).
 */
export function buildCorsOptions() {
  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (env.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error(`CORS blocked for origin: ${origin}`);
      err.status = 403;
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}
