import axios from 'axios';
import { normalizeTrack } from './providerBase.js';
import { findCategoryConfig, findLanguageConfig } from './categoryConfig.js';
import {
  extractReleaseYear,
  matchesYearFilter,
  parseSearchInput,
} from './searchQueryParser.js';

const AUDIUS_API_URL = 'https://api.audius.co/v1';
const APP_NAME = 'TuneFlow';
const REQUEST_TIMEOUT = 7500;

function inferLanguage(track, fallbackLanguage = null) {
  if (fallbackLanguage) return fallbackLanguage;
  const haystack = `${track.title || ''} ${track.tags || ''} ${track.genre || ''}`.toLowerCase();
  if (haystack.includes('bhojpuri')) return 'Bhojpuri';
  if (haystack.includes('punjabi')) return 'Punjabi';
  if (haystack.includes('bollywood') || haystack.includes('hindi') || haystack.includes('bhajan')) {
    return 'Hindi';
  }
  return null;
}

function mapAudiusTrack(track, fallbackLanguage = null) {
  const artwork =
    track.artwork?.['480x480'] ||
    track.artwork?.['1000x1000'] ||
    track.artwork?.['150x150'] ||
    null;

  const artistName = track.user?.name || track.user?.handle || 'Audius Artist';
  const license = track.license || 'Audius Open Stream';

  return normalizeTrack({
    id: `aud_${track.id}`,
    title: track.title,
    artist: artistName,
    album: track.album_name || track.genre || 'Single',
    coverImage: artwork,
    audioUrl: `${AUDIUS_API_URL}/tracks/${encodeURIComponent(track.id)}/stream?app_name=${APP_NAME}`,
    duration: Number(track.duration) || 0,
    genre: track.genre || 'Independent',
    language: inferLanguage(track, fallbackLanguage),
    releaseYear: extractReleaseYear(track.release_date || track.created_at),
    streamType: 'full',
    isPlayable: true,
    source: 'Audius',
    license,
    licenseUrl: 'https://audius.co/legal/terms-of-use',
    attribution: `${artistName} · ${license} (Audius)`,
    externalUrl: track.permalink ? `https://audius.co${track.permalink}` : null,
  });
}

export const audiusProvider = {
  id: 'audius',
  name: 'Audius',

  isConfigured() {
    return true;
  },

  async search({
    query = '',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 10,
  } = {}) {
    const parsed = parseSearchInput({ query, category, genre, language });
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 25);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const catCfg = findCategoryConfig(parsed.category || category || genre);
    const langCfg = findLanguageConfig(parsed.language || language);

    const queryParts = [
      parsed.cleanQuery,
      !parsed.cleanQuery && catCfg?.query ? catCfg.query : '',
      !parsed.cleanQuery && !catCfg?.query && langCfg?.query ? langCfg.query : '',
    ].filter(Boolean);

    const combinedQuery = Array.from(new Set(queryParts.join(' ').split(/\s+/)))
      .join(' ')
      .trim();

    if (!combinedQuery) {
      if (parsed.year || parsed.yearRange) return [];
      return this.getDiscovery({ section: 'trending', page, limit: safeLimit });
    }

    const { data } = await axios.get(`${AUDIUS_API_URL}/tracks/search`, {
      timeout: REQUEST_TIMEOUT,
      params: {
        query: combinedQuery,
        app_name: APP_NAME,
        limit: parsed.year || parsed.yearRange ? 40 : safeLimit,
        offset,
      },
    });

    const rows = Array.isArray(data?.data) ? data.data : [];
    const resolvedLanguage = langCfg?.label || catCfg?.language || null;

    let mapped = rows
      .filter((t) => Boolean(t?.id) && t.is_streamable !== false && t.access?.stream !== false)
      .map((t) => mapAudiusTrack(t, resolvedLanguage));

    if (parsed.year || parsed.yearRange) {
      mapped = mapped.filter((t) => matchesYearFilter(t, parsed));
    }

    return mapped.slice(0, safeLimit);
  },

  async getDiscovery({
    section = 'trending',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 8,
  } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 20);
    const catCfg = findCategoryConfig(category || genre);
    const langCfg = findLanguageConfig(language);

    if (catCfg?.query || langCfg?.query || (genre && genre.toLowerCase() !== 'all')) {
      return this.search({
        genre,
        category,
        language,
        page,
        limit: safeLimit,
      });
    }

    const timeMap = {
      trending: 'week',
      new: 'month',
      recommended: 'allTime',
    };

    const { data } = await axios.get(`${AUDIUS_API_URL}/tracks/trending`, {
      timeout: REQUEST_TIMEOUT,
      params: {
        app_name: APP_NAME,
        time: timeMap[section] || 'week',
        limit: safeLimit,
      },
    });

    const rows = Array.isArray(data?.data) ? data.data : [];
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    return rows
      .filter((t) => Boolean(t?.id) && t.is_streamable !== false && t.access?.stream !== false)
      .slice(offset, offset + safeLimit)
      .map((t) => mapAudiusTrack(t, null));
  },

  async getTrackById(rawId) {
    const match = String(rawId).match(/^aud_(.+)$/);
    if (!match) return null;

    const audiusId = match[1];
    const { data } = await axios.get(
      `${AUDIUS_API_URL}/tracks/${encodeURIComponent(audiusId)}`,
      {
        timeout: REQUEST_TIMEOUT,
        params: { app_name: APP_NAME },
      }
    );

    const track = data?.data;
    if (!track || track.is_streamable === false || track.access?.stream === false) {
      return null;
    }
    return mapAudiusTrack(track);
  },
};
