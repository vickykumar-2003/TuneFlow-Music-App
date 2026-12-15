import dns from 'node:dns';
import mongoose from 'mongoose';
import { env, validateMongoUriFormat } from './env.js';

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Tests SRV DNS resolution using the system resolver first.
 * Only falls back to public DNS resolvers (8.8.8.8, 1.1.1.1) if local SRV lookup fails,
 * preserving normal OS/network DNS behavior when working.
 */
async function ensureSrvDnsIfNeeded(uri, hostname) {
  if (!uri.startsWith('mongodb+srv://') || !hostname) return;

  const srvRecord = `_mongodb._tcp.${hostname}`;
  try {
    await dns.promises.resolveSrv(srvRecord);
  } catch {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await dns.promises.resolveSrv(srvRecord);
      console.info('[TuneFlow DB] Used fallback DNS (8.8.8.8, 1.1.1.1) for MongoDB SRV lookup.');
    } catch {
      // Let Mongoose report the underlying connection error cleanly
    }
  }
}

function formatConnectionError(err) {
  const msg = String(err?.message || err || 'Unknown database error');

  if (/bad auth|authentication failed/i.test(msg)) {
    return 'MongoDB authentication failed. Verify your Atlas database username/password in server/.env (no "< >" brackets, and URL-encode special characters).';
  }
  if (/querySrv|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
    return 'Unable to resolve or reach MongoDB cluster. Check your internet connection, DNS settings, and Atlas Network Access IP allowlist.';
  }
  if (/SSL|TLS|alert/i.test(msg)) {
    return 'TLS handshake failed with MongoDB Atlas. Ensure your IP address is allowed in Atlas Network Access and your system clock / Node TLS environment is healthy.';
  }
  return msg;
}

export async function connectDB() {
  const check = validateMongoUriFormat(env.mongoUri);
  if (!check.valid) {
    throw new Error(check.reason);
  }

  await ensureSrvDnsIfNeeded(env.mongoUri, check.hostname);

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('[TuneFlow DB] MongoDB connected successfully.');
    return true;
  } catch (err) {
    throw new Error(formatConnectionError(err));
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[TuneFlow DB] Disconnected from MongoDB.');
  }
}

mongoose.connection.on('error', (err) => {
  console.error('[TuneFlow DB] Connection runtime error:', formatConnectionError(err));
});

mongoose.connection.on('disconnected', () => {
  console.warn('[TuneFlow DB] MongoDB disconnected.');
});
