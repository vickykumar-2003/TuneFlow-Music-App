import axios from 'axios';
import { normalizeTrack } from './providerBase.js';
import { findCategoryConfig, findLanguageConfig } from './categoryConfig.js';
import {
  extractReleaseYear,
  matchesYearFilter,
  parseSearchInput,
} from './searchQueryParser.js';

const ITUNES_SEARCH_URL = 'https://itunes.apple.com/search';
const ITUNES_LOOKUP_URL = 'https://itunes.apple.com/lookup';
const REQUEST_TIMEOUT = 7500;

function inferItunesLanguage(item, fallbackLanguage = null) {
  if (fallbackLanguage) return fallbackLanguage;
  const genre = String(item.primaryGenreName || '').toLowerCase();
  const text = `${item.trackName || ''} ${item.collectionName || ''} ${item.artistName || ''}`.toLowerCase();

  if (text.includes('bhojpuri') || genre.includes('bhojpuri')) return 'Bhojpuri';
  if (text.includes('punjabi') || genre.includes('punjabi')) return 'Punjabi';
  if (genre.includes('bollywood') || genre.includes('hindi') || text.includes('hindi')) {
    return 'Hindi';
  }
  if (genre.includes('devotional') || genre.includes('indian')) return 'Hindi';
  return null;
}

function mapItunesTrack(item, fallbackLanguage = null) {
  const artwork = item.artworkUrl100
    ? item.artworkUrl100.replace(/100x100bb\.(jpg|png)/i, '600x600bb.$1')
    : item.artworkUrl60 || null;

  const releaseYear = extractReleaseYear(item.releaseDate);
  const previewUrl = item.previewUrl || null;

  return normalizeTrack({
    id: `itu_${item.trackId}`,
    title: item.trackName,
    artist: item.artistName,
    album: item.collectionName || 'Single',
    coverImage: artwork,
    audioUrl: previewUrl,
    duration: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 0,
    genre: item.primaryGenreName || 'Music',
    language: inferItunesLanguage(item, fallbackLanguage),
    releaseYear,
    streamType: previewUrl ? 'preview' : 'metadata',
    isPlayable: Boolean(previewUrl),
    source: 'iTunes Catalog',
    license: previewUrl ? '30s Official Preview (Apple iTunes)' : 'Metadata Only (Apple iTunes)',
    licenseUrl: item.trackViewUrl || null,
    attribution: `${item.artistName} · iTunes Store Catalog`,
    externalUrl: item.trackViewUrl || null,
  });
}

async function fetchItunesTerm(term, limit = 25, country = 'IN') {
  const { data } = await axios.get(ITUNES_SEARCH_URL, {
    timeout: REQUEST_TIMEOUT,
    params: {
      term,
      country,
      media: 'music',
      entity: 'song',
      limit: Math.min(Math.max(limit, 1), 100),
    },
  });
  return Array.isArray(data?.results) ? data.results : [];
}

function getEraSeedTerms(parsed) {
  const y = parsed.year || parsed.yearRange?.from;
  if (y && y < 2005) {
    return ['kumar sanu hits', 'udit narayan alka yagnik', 'hindi 90s bollywood', 'lata mangeshkar'];
  }
  if (y && y < 2015) {
    return ['bollywood 2010 hits', 'sonu nigam shreya ghoshal', 'punjabi hits'];
  }
  return ['arijit singh', 'diljit dosanjh', 'ap dhillon', 'pawan singh'];
}

export const itunesProvider = {
  id: 'itunes',
  name: 'iTunes Catalog',

  isConfigured() {
    return true;
  },

  async search({
    query = '',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 15,
  } = {}) {
    const parsed = parseSearchInput({ query, category, genre, language });
    const catCfg = findCategoryConfig(parsed.category || category || genre);
    const langCfg = findLanguageConfig(parsed.language || language);
    const resolvedLanguage = langCfg?.label || catCfg?.language || null;

    const searchParts = [
      parsed.cleanQuery,
      !parsed.cleanQuery && catCfg?.query ? catCfg.query : '',
      !parsed.cleanQuery && !catCfg?.query && langCfg?.query ? langCfg.query : '',
    ].filter(Boolean);

    const searchTerm = searchParts.join(' ').trim();
    const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 50);

    let rawItems = [];

    if ((parsed.year || parsed.yearRange) && !searchTerm) {
      // Pure year/decade query (e.g. "1999 Songs", "1990s Songs") — search era-relevant Indian/global catalogs then filter strictly by releaseDate
      const seeds = getEraSeedTerms(parsed);
      const settled = await Promise.allSettled(
        seeds.map((seed) => fetchItunesTerm(seed, 50, 'IN'))
      );
      for (const res of settled) {
        if (res.status === 'fulfilled') rawItems.push(...res.value);
      }
    } else if (parsed.isLatest && !searchTerm) {
      const settled = await Promise.allSettled(
        ['arijit singh', 'diljit dosanjh', 'punjabi latest', 'bhojpuri latest'].map((seed) =>
          fetchItunesTerm(seed, 25, 'IN')
        )
      );
      for (const res of settled) {
        if (res.status === 'fulfilled') rawItems.push(...res.value);
      }
    } else if (searchTerm) {
      // Fetch extra items when year/decade filter or pagination is active
      const fetchLimit = parsed.year || parsed.yearRange ? 100 : Math.min(safeLimit * page + 15, 100);
      rawItems = await fetchItunesTerm(searchTerm, fetchLimit, 'IN');
    } else {
      rawItems = await fetchItunesTerm('hindi bollywood hits', 25, 'IN');
    }

    let mapped = rawItems
      .filter((item) => item?.trackId && item?.trackName)
      .map((item) => mapItunesTrack(item, resolvedLanguage));

    if (parsed.year || parsed.yearRange) {
      mapped = mapped.filter((track) => matchesYearFilter(track, parsed));
    }

    if (parsed.isLatest) {
      mapped.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
    }

    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;
    return mapped.slice(offset, offset + safeLimit);
  },

  async getDiscovery({
    section = 'trending',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 8,
  } = {}) {
    const queryMap = {
      trending: 'hindi trending hits',
      new: 'latest bollywood punjabi',
      recommended: 'arijit singh shreya ghoshal',
    };
    const catCfg = findCategoryConfig(category || genre);
    const term = catCfg?.query || queryMap[section] || 'hindi hits';
    return this.search({
      query: term,
      category,
      genre,
      language,
      page,
      limit,
    });
  },

  async getTrackById(rawId) {
    const match = String(rawId).match(/^itu_(\d+)$/);
    if (!match) return null;
    const { data } = await axios.get(ITUNES_LOOKUP_URL, {
      timeout: REQUEST_TIMEOUT,
      params: { id: match[1], country: 'IN' },
    });
    const item = data?.results?.[0];
    return item?.trackName ? mapItunesTrack(item) : null;
  },
};
