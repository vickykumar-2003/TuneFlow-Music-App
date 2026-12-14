import api, { getApiErrorMessage } from './api';

export async function fetchHomeFeed() {
  try {
    const { data } = await api.get('/songs/home');
    return {
      trendingHindi: Array.isArray(data?.trendingHindi) ? data.trendingHindi : [],
      punjabiCollection: Array.isArray(data?.punjabiCollection) ? data.punjabiCollection : [],
      bhojpuriHits: Array.isArray(data?.bhojpuriHits) ? data.bhojpuriHits : [],
      bollywoodHits: Array.isArray(data?.bollywoodHits) ? data.bollywoodHits : [],
      romanticAndSad: Array.isArray(data?.romanticAndSad) ? data.romanticAndSad : [],
      newReleases: Array.isArray(data?.newReleases) ? data.newReleases : [],
      recommended: Array.isArray(data?.recommended) ? data.recommended : [],
      providers: Array.isArray(data?.providers) ? data.providers : [],
      error: null,
    };
  } catch (err) {
    return {
      trendingHindi: [],
      punjabiCollection: [],
      bhojpuriHits: [],
      bollywoodHits: [],
      romanticAndSad: [],
      newReleases: [],
      recommended: [],
      providers: [],
      error: getApiErrorMessage(err, 'Unable to load music catalog.'),
    };
  }
}

export async function fetchDiscoverySection({
  section = 'trending',
  genre = '',
  category = '',
  language = '',
  page = 1,
  limit = 10,
} = {}) {
  try {
    const { data } = await api.get('/songs', {
      params: { section, genre, category, language, page, limit },
    });
    return {
      tracks: Array.isArray(data?.tracks) ? data.tracks : [],
      providers: Array.isArray(data?.providers) ? data.providers : [],
      warnings: Array.isArray(data?.warnings) ? data.warnings : [],
      error: null,
    };
  } catch (err) {
    return {
      tracks: [],
      providers: [],
      warnings: [],
      error: getApiErrorMessage(err, 'Unable to load music catalog.'),
    };
  }
}

export async function searchCatalog({
  q = '',
  genre = '',
  category = '',
  language = '',
  page = 1,
  limit = 16,
} = {}) {
  try {
    const { data } = await api.get('/songs/search', {
      params: { q, genre, category, language, page, limit },
    });
    return {
      tracks: Array.isArray(data?.tracks) ? data.tracks : [],
      total: Number(data?.total) || 0,
      hasMore: Boolean(data?.hasMore),
      parsedQuery: data?.parsedQuery || null,
      providers: Array.isArray(data?.providers) ? data.providers : [],
      warnings: Array.isArray(data?.warnings) ? data.warnings : [],
      error: null,
    };
  } catch (err) {
    return {
      tracks: [],
      total: 0,
      hasMore: false,
      parsedQuery: null,
      providers: [],
      warnings: [],
      error: getApiErrorMessage(err, 'Search failed.'),
    };
  }
}

export async function verifyTrackStream(id) {
  try {
    const { data } = await api.get(`/songs/${encodeURIComponent(id)}/verify`);
    return data;
  } catch (err) {
    return { ok: false, reason: getApiErrorMessage(err) };
  }
}

export async function fetchProviderStatuses() {
  try {
    const { data } = await api.get('/songs/providers/status');
    return Array.isArray(data?.providers) ? data.providers : [];
  } catch {
    return [];
  }
}
