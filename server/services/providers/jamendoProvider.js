import axios from 'axios';
import { normalizeTrack } from './providerBase.js';
import { findCategoryConfig, findLanguageConfig } from './categoryConfig.js';
import {
  extractReleaseYear,
  matchesYearFilter,
  parseSearchInput,
} from './searchQueryParser.js';

const JAMENDO_API_URL = 'https://api.jamendo.com/v3.0';
const REQUEST_TIMEOUT = 7000;

function getClientId() {
  const id = process.env.JAMENDO_CLIENT_ID;
  if (!id || id === 'your_jamendo_client_id_here') return null;
  return id;
}

function formatJamendoLicense(licenseUrl) {
  if (!licenseUrl) return 'Creative Commons';
  const match = String(licenseUrl).match(/licenses\/([^/]+)/i);
  return match ? `CC ${match[1].toUpperCase()}` : 'Creative Commons';
}

function mapJamendoTrack(track, fallbackLanguage = null) {
  const license = formatJamendoLicense(track.license_ccurl);
  const genreTag = track.musicinfo?.tags?.genres?.[0] || 'Independent';
  return normalizeTrack({
    id: `jam_${track.id}`,
    title: track.name,
    artist: track.artist_name,
    album: track.album_name || 'Single',
    coverImage: track.album_image || track.image || null,
    audioUrl: track.audio,
    duration: Number(track.duration) || 0,
    genre: genreTag,
    language: fallbackLanguage,
    releaseYear: extractReleaseYear(track.releasedate),
    streamType: 'full',
    isPlayable: Boolean(track.audio),
    source: 'Jamendo',
    license,
    licenseUrl: track.license_ccurl || null,
    attribution: `${track.artist_name} · ${license} (Jamendo)`,
    externalUrl: track.shareurl || null,
  });
}

export const jamendoProvider = {
  id: 'jamendo',
  name: 'Jamendo',

  isConfigured() {
    return Boolean(getClientId());
  },

  async search({
    query = '',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 10,
    order = 'popularity_total',
  } = {}) {
    const clientId = getClientId();
    if (!clientId) return [];

    const parsed = parseSearchInput({ query, category, genre, language });
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 30);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const catCfg = findCategoryConfig(parsed.category || category || genre);
    const langCfg = findLanguageConfig(parsed.language || language);

    const params = {
      client_id: clientId,
      format: 'json',
      audioformat: 'mp32',
      include: 'musicinfo',
      limit: safeLimit,
      offset,
      order: parsed.isLatest ? 'releasedate_desc' : order,
    };

    const searchText = [parsed.cleanQuery, !parsed.cleanQuery ? catCfg?.query || '' : '']
      .filter(Boolean)
      .join(' ')
      .trim();

    // Use Jamendo's `search` param so track title, artist name, and album name all match
    if (searchText) params.search = searchText;

    const tags =
      catCfg?.jamendoTags ||
      (genre.trim() && genre.trim().toLowerCase() !== 'all' ? genre.trim().toLowerCase() : '');
    if (tags && !parsed.cleanQuery) params.fuzzytags = tags;

    const jamendoLang = langCfg?.jamendoLang || catCfg?.jamendoLang;
    if (jamendoLang) params.lang = jamendoLang;

    if (parsed.year) {
      params.datebetween = `${parsed.year}-01-01_${parsed.year}-12-31`;
    } else if (parsed.yearRange) {
      params.datebetween = `${parsed.yearRange.from}-01-01_${parsed.yearRange.to}-12-31`;
    }

    const { data } = await axios.get(`${JAMENDO_API_URL}/tracks/`, {
      timeout: REQUEST_TIMEOUT,
      params,
    });

    const results = data?.results || [];
    const resolvedLanguage = langCfg?.label || catCfg?.language || null;
    const mapped = results
      .filter((t) => Boolean(t.audio))
      .map((t) => mapJamendoTrack(t, resolvedLanguage));

    return parsed.year || parsed.yearRange
      ? mapped.filter((t) => matchesYearFilter(t, parsed))
      : mapped;
  },

  async getDiscovery({
    section = 'trending',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 8,
  } = {}) {
    const orderMap = {
      trending: 'popularity_total',
      new: 'releasedate_desc',
      recommended: 'popularity_week',
    };
    return this.search({
      genre,
      category,
      language,
      page,
      limit,
      order: orderMap[section] || 'popularity_total',
    });
  },

  async getTrackById(rawId) {
    const clientId = getClientId();
    if (!clientId) return null;

    const jamendoId = String(rawId).replace(/^jam_/, '');
    const { data } = await axios.get(`${JAMENDO_API_URL}/tracks/`, {
      timeout: REQUEST_TIMEOUT,
      params: {
        client_id: clientId,
        format: 'json',
        audioformat: 'mp32',
        include: 'musicinfo',
        id: jamendoId,
      },
    });

    const track = data?.results?.[0];
    return track?.audio ? mapJamendoTrack(track) : null;
  },
};
