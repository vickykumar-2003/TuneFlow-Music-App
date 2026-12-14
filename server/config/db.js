import mongoose from 'mongoose';
import { env } from './env.js';

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDB() {
  if (!env.mongoUri) {
    console.warn(
      '[TuneFlow DB] MONGO_URI is not set. Running without database persistence.'
    );
    return false;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[TuneFlow DB] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (err) {
    console.error('[TuneFlow DB] MongoDB connection error:', err.message);
    return false;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[TuneFlow DB] Disconnected from MongoDB.');
  }
}

mongoose.connection.on('error', (err) => {
  console.error('[TuneFlow DB] Connection runtime error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('[TuneFlow DB] MongoDB disconnected.');
});
