import { internetArchiveProvider } from './providers/internetArchiveProvider.js';
import { jamendoProvider } from './providers/jamendoProvider.js';
import { verifyAudioUrl } from './providers/providerBase.js';
import { isDbConnected } from '../config/db.js';
import Song from '../models/Song.js';

const providers = [jamendoProvider, internetArchiveProvider];

function persistTracksInBackground(tracks = []) {
  if (!isDbConnected() || !Array.isArray(tracks) || tracks.length === 0) return;

  const ops = tracks
    .filter((t) => Boolean(t?.audioUrl && t?.id))
    .map((t) => ({
      updateOne: {
        filter: { externalId: String(t.id) },
        update: {
          $set: {
            externalId: String(t.id),
            title: t.title,
            artist: t.artist,
            album: t.album || 'Single',
            coverImage: t.coverImage || null,
            audioUrl: t.audioUrl,
            duration: Number.isFinite(Number(t.duration)) ? Math.max(0, Math.round(Number(t.duration))) : 0,
            genre: t.genre || 'General',
            source: t.source,
            license: t.license,
            licenseUrl: t.licenseUrl || null,
            attribution: t.attribution || null,
            externalUrl: t.externalUrl || null,
          },
        },
        upsert: true,
      },
    }));

  if (ops.length > 0) {
    Song.bulkWrite(ops, { ordered: false }).catch((err) => {
      console.warn('[TuneFlow DB] Background song cache warning:', err.message);
    });
  }
}

// Short-lived in-memory cache (3 minutes) to reduce latency on mobile connections
const cache = new Map();
const CACHE_TTL_MS = 3 * 60 * 1000;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function registerProvider(provider) {
  if (!provider?.id || typeof provider.search !== 'function') {
    throw new Error('Invalid music provider adapter');
  }
  if (!providers.some((p) => p.id === provider.id)) {
    providers.push(provider);
  }
}

export function getProviderStatuses() {
  return providers.map((p) => ({
    id: p.id,
    name: p.name,
    configured: p.isConfigured(),
  }));
}

export async function discoverSongs({ section = 'trending', genre = '', page = 1, limit = 12 } = {}) {
  const cacheKey = `discover:${section}:${genre}:${page}:${limit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const active = providers.filter((p) => p.isConfigured());
  const perProviderLimit = Math.max(4, Math.ceil(limit / Math.max(active.length, 1)));

  const settled = await Promise.allSettled(
    active.map((p) => p.getDiscovery({ section, genre, page, limit: perProviderLimit }))
  );

  const tracks = [];
  const errors = [];

  settled.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      tracks.push(...res.value);
    } else {
      errors.push({
        provider: active[idx].id,
        message: res.reason?.message || 'Provider unavailable',
      });
    }
  });

  const payload = {
    tracks: tracks.slice(0, limit),
    providers: getProviderStatuses(),
    warnings: errors,
  };

  if (payload.tracks.length > 0) {
    setCached(cacheKey, payload);
    persistTracksInBackground(payload.tracks);
  }
  return payload;
}

export async function searchSongs({ query = '', genre = '', page = 1, limit = 16 } = {}) {
  const cacheKey = `search:${query.toLowerCase()}:${genre.toLowerCase()}:${page}:${limit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const active = providers.filter((p) => p.isConfigured());
  const perProviderLimit = Math.max(4, Math.ceil(limit / Math.max(active.length, 1)));

  const settled = await Promise.allSettled(
    active.map((p) => p.search({ query, genre, page, limit: perProviderLimit }))
  );

  const tracks = [];
  const warnings = [];

  settled.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      tracks.push(...res.value);
    } else {
      warnings.push({
        provider: active[idx].id,
        message: res.reason?.message || 'Search failed',
      });
    }
  });

  const payload = {
    tracks: tracks.slice(0, limit),
    providers: getProviderStatuses(),
    warnings,
  };

  if (payload.tracks.length > 0) {
    setCached(cacheKey, payload);
    persistTracksInBackground(payload.tracks);
  }
  return payload;
}

export async function getSongById(id) {
  const cacheKey = `track:${id}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  if (isDbConnected()) {
    const dbSong = await Song.findByAnyId(id);
    if (dbSong) {
      const normalized = dbSong.toJSON();
      setCached(cacheKey, normalized);
      return normalized;
    }
  }

  for (const provider of providers) {
    if (!provider.isConfigured()) continue;
    try {
      const track = await provider.getTrackById(id);
      if (track) {
        setCached(cacheKey, track);
        if (isDbConnected()) {
          Song.upsertFromTrack(track).catch(() => {});
        }
        return track;
      }
    } catch {
      // Try next provider
    }
  }
  return null;
}

/**
 * Ensures a track object or ID exists in MongoDB and returns its Mongoose Song document.
 */
export async function ensureSongInDb(trackOrId) {
  if (!isDbConnected()) return null;

  if (typeof trackOrId === 'string') {
    const existing = await Song.findByAnyId(trackOrId);
    if (existing) return existing;
    const fetched = await getSongById(trackOrId);
    return fetched ? Song.upsertFromTrack(fetched) : null;
  }

  if (trackOrId && typeof trackOrId === 'object') {
    const lookupId = trackOrId._id || trackOrId.id || trackOrId.externalId;
    if (lookupId) {
      const existing = await Song.findByAnyId(lookupId);
      if (existing) return existing;
    }
    return Song.upsertFromTrack(trackOrId);
  }

  return null;
}

export async function verifySongStream(id) {
  const track = await getSongById(id);
  if (!track) {
    return { found: false, ok: false, reason: 'Track not found' };
  }
  const check = await verifyAudioUrl(track.audioUrl);
  return { found: true, track, ...check };
}
