import api, { getApiErrorMessage } from './api';

export async function fetchDiscoverySection({
  section = 'trending',
  genre = '',
  page = 1,
  limit = 10,
} = {}) {
  try {
    const { data } = await api.get('/songs', {
      params: { section, genre, page, limit },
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

export async function searchCatalog({ q = '', genre = '', page = 1, limit = 16 } = {}) {
  try {
    const { data } = await api.get('/songs/search', {
      params: { q, genre, page, limit },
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
