import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(__dirname, '../.env');

// Always load server/.env regardless of the working directory used to launch Node
dotenv.config({ path: serverEnvPath });

function cleanEnvValue(value) {
  if (value === undefined || value === null) return '';
  let trimmed = String(value).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseAllowedOrigins() {
  const raw =
    cleanEnvValue(process.env.ALLOWED_ORIGINS) ||
    cleanEnvValue(process.env.CLIENT_URL) ||
    'http://localhost:5173';

  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export const env = {
  port: Number(cleanEnvValue(process.env.PORT)) || 5000,
  nodeEnv: cleanEnvValue(process.env.NODE_ENV) || 'development',
  isProduction: cleanEnvValue(process.env.NODE_ENV) === 'production',
  mongoUri: cleanEnvValue(process.env.MONGO_URI),
  jwtSecret: cleanEnvValue(process.env.JWT_SECRET),
  jwtExpiresIn: cleanEnvValue(process.env.JWT_EXPIRES_IN) || '7d',
  jamendoClientId: cleanEnvValue(process.env.JAMENDO_CLIENT_ID),
  cloudinaryCloudName: cleanEnvValue(process.env.CLOUDINARY_CLOUD_NAME),
  cloudinaryUploadPreset: cleanEnvValue(process.env.CLOUDINARY_UPLOAD_PRESET),
  allowedOrigins: parseAllowedOrigins(),
};

/**
 * Validates MongoDB URI syntax without ever including credentials in error messages.
 */
export function validateMongoUriFormat(uri) {
  if (!uri) {
    return { valid: false, reason: 'MONGO_URI is missing in server/.env.' };
  }

  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    return {
      valid: false,
      reason: 'MONGO_URI must start with "mongodb://" or "mongodb+srv://".',
    };
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    return {
      valid: false,
      reason:
        'MONGO_URI is malformed. If your password contains special characters (@, :, /, #, %), URL-encode them.',
    };
  }

  if (!parsed.hostname) {
    return { valid: false, reason: 'MONGO_URI is missing a valid cluster hostname.' };
  }

  // Detect literal "<password>" placeholder brackets left over from Atlas template strings
  if (parsed.password && /^%3C.*%3E$/i.test(parsed.password)) {
    return {
      valid: false,
      reason:
        'MONGO_URI password is wrapped in "< >" brackets. Remove the angle brackets around your password.',
    };
  }

  if (uri.startsWith('mongodb+srv://') && (!parsed.username || !parsed.password)) {
    return {
      valid: false,
      reason: 'MONGO_URI is missing a database username or password.',
    };
  }

  return { valid: true, hostname: parsed.hostname, dbName: parsed.pathname.replace(/^\//, '') };
}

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
