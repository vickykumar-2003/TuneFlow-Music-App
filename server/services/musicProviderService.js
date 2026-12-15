import { itunesProvider } from './providers/itunesProvider.js';
import { audiusProvider } from './providers/audiusProvider.js';
import { internetArchiveProvider } from './providers/internetArchiveProvider.js';
import { jamendoProvider } from './providers/jamendoProvider.js';
import { musicBrainzProvider } from './providers/musicBrainzProvider.js';
import { MUSIC_CATEGORIES } from './providers/categoryConfig.js';
import { verifyAudioUrl } from './providers/providerBase.js';
import {
  matchesYearFilter,
  parseSearchInput,
} from './providers/searchQueryParser.js';
import { isDbConnected } from '../config/db.js';
import Song from '../models/Song.js';

const providers = [
  audiusProvider,
  jamendoProvider,
  internetArchiveProvider,
  itunesProvider,
  musicBrainzProvider,
];

function persistTracksInBackground(tracks = []) {
  if (!isDbConnected() || !Array.isArray(tracks) || tracks.length === 0) return;

  const ops = tracks
    .filter((t) => Boolean(t?.id))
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
            audioUrl: t.audioUrl || null,
            duration: Number.isFinite(Number(t.duration))
              ? Math.max(0, Math.round(Number(t.duration)))
              : 0,
            genre: t.genre || 'General',
            language: t.language || null,
            releaseYear: Number.isInteger(Number(t.releaseYear))
              ? Number(t.releaseYear)
              : null,
            streamType: t.streamType || (t.audioUrl ? 'full' : 'metadata'),
            isPlayable: typeof t.isPlayable === 'boolean' ? t.isPlayable : Boolean(t.audioUrl),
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

function normalizeDedupeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '') // ignore parenthetical "(From ...)" differences
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function dedupeTracks(tracks = []) {
  const byId = new Set();
  const bySignature = new Map();
  const unique = [];

  for (const track of tracks) {
    if (!track?.id) continue;
    if (byId.has(track.id)) continue;

    const sig = `${normalizeDedupeKey(track.title)}::${normalizeDedupeKey(track.artist)}`;
    const existingIdx = bySignature.get(sig);

    if (existingIdx !== undefined) {
      // Prefer playable full/preview entries or entries with artwork/releaseYear over metadata-only duplicates
      const existing = unique[existingIdx];
      const existingWeight =
        (existing.isPlayable ? 4 : 0) +
        (existing.streamType === 'full' ? 2 : 0) +
        (existing.coverImage ? 1 : 0) +
        (existing.releaseYear ? 1 : 0);
      const nextWeight =
        (track.isPlayable ? 4 : 0) +
        (track.streamType === 'full' ? 2 : 0) +
        (track.coverImage ? 1 : 0) +
        (track.releaseYear ? 1 : 0);

      if (nextWeight > existingWeight) {
        unique[existingIdx] = track;
        byId.add(track.id);
      }
      continue;
    }

    byId.add(track.id);
    bySignature.set(sig, unique.length);
    unique.push(track);
  }

  return unique;
}

export function scoreTrackRelevance(track, parsed) {
  let score = 0;
  const title = String(track.title || '').toLowerCase();
  const artist = String(track.artist || '').toLowerCase();
  const album = String(track.album || '').toLowerCase();
  const genre = String(track.genre || '').toLowerCase();
  const language = String(track.language || '').toLowerCase();
  const q = parsed.cleanQuery;

  if (q) {
    if (title === q) score += 130;
    else if (title.startsWith(q)) score += 75;
    else if (title.includes(q)) score += 45;

    if (artist === q) score += 120;
    else if (artist.startsWith(q)) score += 70;
    else if (artist.includes(q)) score += 50;

    if (album.includes(q)) score += 25;

    const haystack = `${title} ${artist} ${album} ${genre} ${language}`;
    for (const token of parsed.tokens) {
      if (title.includes(token)) score += 18;
      if (artist.includes(token)) score += 18;
      if (album.includes(token)) score += 10;
      if (haystack.includes(token)) score += 6;
    }
  }

  if (parsed.language && language === parsed.language.toLowerCase()) {
    score += 22;
  }

  if (parsed.year && track.releaseYear === parsed.year) {
    score += 40;
  } else if (
    parsed.yearRange &&
    track.releaseYear >= parsed.yearRange.from &&
    track.releaseYear <= parsed.yearRange.to
  ) {
    score += 30;
  }

  if (track.streamType === 'full') score += 45;
  else if (track.streamType === 'preview') score += 10;

  if (track.source === 'Personal Upload') score += 15;
  if (track.coverImage) score += 4;
  if (track.releaseYear) score += 3;

  return score;
}

export function invalidateCatalogCache() {
  cache.clear();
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

export function getCategories() {
  return MUSIC_CATEGORIES;
}

export async function discoverSongs({
  section = 'trending',
  genre = '',
  category = '',
  language = '',
  fullOnly = false,
  page = 1,
  limit = 12,
} = {}) {
  const onlyFull = fullOnly === true || fullOnly === 'true';
  const cacheKey = `discover:v2:${section}:${genre}:${category}:${language}:${onlyFull}:${page}:${limit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const active = providers.filter(
    (p) => p.isConfigured() && p.id !== 'musicbrainz'
  );
  const perProviderLimit = Math.max(5, Math.ceil(limit / Math.max(active.length - 1, 1)) + 2);

  const [dbTracks, ...settled] = await Promise.all([
    page === 1
      ? searchDatabaseSongs(
          parseSearchInput({ query: '', category, genre, language }),
          6,
          true
        )
      : Promise.resolve([]),
    ...active.map((p) =>
      p.getDiscovery({ section, genre, category, language, page, limit: perProviderLimit })
    ),
  ]);

  const tracks = [...dbTracks];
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

  let sorted = dedupeTracks(tracks).sort((a, b) => {
    const rank = (t) => (t.streamType === 'full' ? 2 : t.streamType === 'preview' ? 1 : 0);
    return rank(b) - rank(a);
  });

  if (onlyFull) {
    sorted = sorted.filter((t) => t.streamType === 'full' && t.isPlayable);
  }

  const payload = {
    tracks: sorted.slice(0, limit),
    providers: getProviderStatuses(),
    warnings: errors,
  };

  if (payload.tracks.length > 0) {
    setCached(cacheKey, payload);
    persistTracksInBackground(payload.tracks);
  }
  return payload;
}

async function searchDatabaseSongs(parsed, limit = 10, includeRecentUploads = false) {
  if (!isDbConnected()) return [];
  if (
    !includeRecentUploads &&
    !parsed.cleanQuery &&
    !parsed.language &&
    !parsed.category &&
    !parsed.year &&
    !parsed.yearRange
  ) {
    return [];
  }

  try {
    const filter = {};
    const orClauses = [];

    if (parsed.cleanQuery) {
      const escaped = parsed.cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      orClauses.push(
        { title: regex },
        { artist: regex },
        { album: regex },
        { genre: regex },
        { language: regex }
      );
    }

    if (parsed.language) {
      const escapedLang = parsed.language.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const langRegex = new RegExp(escapedLang, 'i');
      orClauses.push({ language: langRegex }, { genre: langRegex });
    } else if (parsed.category) {
      const escapedCat = parsed.category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const catRegex = new RegExp(escapedCat, 'i');
      orClauses.push({ genre: catRegex }, { title: catRegex }, { language: catRegex });
    }

    if (orClauses.length > 0) {
      filter.$or = orClauses;
    } else if (includeRecentUploads) {
      filter.source = 'Personal Upload';
    }

    if (parsed.year) {
      filter.releaseYear = parsed.year;
    } else if (parsed.yearRange) {
      filter.releaseYear = {
        $gte: parsed.yearRange.from,
        $lte: parsed.yearRange.to,
      };
    }

    const docs = await Song.find(filter)
      .sort({ uploadedBy: -1, createdAt: -1 })
      .limit(limit);
    return docs.map((d) => d.toJSON());
  } catch {
    return [];
  }
}

export async function searchSongs({
  query = '',
  genre = '',
  category = '',
  language = '',
  fullOnly = false,
  page = 1,
  limit = 16,
} = {}) {
  const onlyFull = fullOnly === true || fullOnly === 'true';
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 16, 1), 30);
  const parsed = parseSearchInput({ query, category, genre, language });

  const cacheKey = `search:v3:${parsed.rawQuery.toLowerCase()}:${parsed.category || ''}:${parsed.language || ''}:${onlyFull}:${safePage}:${safeLimit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const primaryProviders = providers.filter(
    (p) => p.isConfigured() && p.id !== 'musicbrainz'
  );
  const fetchWindow = Math.min(safePage * safeLimit + 10, 45);

  const [dbTracks, ...primarySettled] = await Promise.all([
    safePage === 1 ? searchDatabaseSongs(parsed, 8) : Promise.resolve([]),
    ...primaryProviders.map((p) =>
      p.search({
        query,
        genre,
        category: parsed.category || category,
        language: parsed.language || language,
        page: 1,
        limit: fetchWindow,
      })
    ),
  ]);

  let combined = [...dbTracks];
  const warnings = [];

  primarySettled.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      combined.push(...res.value);
    } else {
      warnings.push({
        provider: primaryProviders[idx].id,
        message: res.reason?.message || 'Search failed',
      });
    }
  });

  // Query MusicBrainz fallback when primary results are sparse or year/decade metadata lookup helps
  if (!onlyFull && (combined.length < safePage * safeLimit || parsed.year || parsed.yearRange)) {
    try {
      const mbTracks = await musicBrainzProvider.search({
        query,
        genre,
        category: parsed.category || category,
        language: parsed.language || language,
        page: 1,
        limit: 10,
      });
      combined.push(...mbTracks);
    } catch (err) {
      warnings.push({
        provider: 'musicbrainz',
        message: err?.message || 'Metadata fallback unavailable',
      });
    }
  }

  // Enforce strict year/decade filter if requested
  if (parsed.year || parsed.yearRange) {
    combined = combined.filter((track) => matchesYearFilter(track, parsed));
  }

  if (onlyFull) {
    combined = combined.filter((track) => track.streamType === 'full' && track.isPlayable);
  }

  // Deduplicate and rank by relevance
  const deduped = dedupeTracks(combined);
  const scored = deduped
    .map((track) => ({ track, score: scoreTrackRelevance(track, parsed) }))
    .sort((a, b) => {
      if (parsed.isLatest && b.track.releaseYear !== a.track.releaseYear) {
        return (b.track.releaseYear || 0) - (a.track.releaseYear || 0);
      }
      return b.score - a.score;
    })
    .map((item) => item.track);

  const start = (safePage - 1) * safeLimit;
  const pageTracks = scored.slice(start, start + safeLimit);
  const hasMore = scored.length > start + safeLimit;

  const payload = {
    tracks: pageTracks,
    total: scored.length,
    page: safePage,
    limit: safeLimit,
    hasMore,
    parsedQuery: {
      cleanQuery: parsed.cleanQuery,
      year: parsed.year,
      yearRange: parsed.yearRange,
      language: parsed.language,
      category: parsed.category,
    },
    providers: getProviderStatuses(),
    warnings,
  };

  if (pageTracks.length > 0) {
    setCached(cacheKey, payload);
    persistTracksInBackground(pageTracks);
  }
  return payload;
}

export async function getHomeCollections() {
  const cacheKey = 'home:collections:v2';
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const [
    hindiRes,
    punjabiRes,
    bhojpuriRes,
    bollywoodRes,
    romanticRes,
    sadRes,
    newRes,
    recommendedRes,
  ] = await Promise.all([
    discoverSongs({ category: 'hindi', limit: 6 }),
    discoverSongs({ category: 'punjabi', limit: 6 }),
    discoverSongs({ category: 'bhojpuri', limit: 6 }),
    discoverSongs({ category: 'bollywood', limit: 6 }),
    discoverSongs({ category: 'romantic', limit: 4 }),
    discoverSongs({ category: 'sad', limit: 4 }),
    discoverSongs({ section: 'new', limit: 6 }),
    discoverSongs({ section: 'recommended', limit: 6 }),
  ]);

  const payload = {
    trendingHindi: hindiRes.tracks,
    punjabiCollection: punjabiRes.tracks,
    bhojpuriHits: bhojpuriRes.tracks,
    bollywoodHits: bollywoodRes.tracks,
    romanticAndSad: dedupeTracks([...romanticRes.tracks, ...sadRes.tracks]).slice(0, 8),
    newReleases: newRes.tracks,
    recommended: recommendedRes.tracks,
    categories: MUSIC_CATEGORIES,
    providers: getProviderStatuses(),
  };

  const hasAnyTracks =
    payload.trendingHindi.length > 0 ||
    payload.punjabiCollection.length > 0 ||
    payload.bhojpuriHits.length > 0 ||
    payload.bollywoodHits.length > 0 ||
    payload.newReleases.length > 0 ||
    payload.recommended.length > 0;

  if (hasAnyTracks) {
    setCached(cacheKey, payload);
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
  if (!track.audioUrl) {
    return {
      found: true,
      track,
      ok: false,
      reason: 'Metadata-only track has no authorized audio stream URL',
    };
  }
  const check = await verifyAudioUrl(track.audioUrl);
  return { found: true, track, ...check };
}
