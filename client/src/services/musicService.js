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
  fullOnly = false,
  page = 1,
  limit = 10,
} = {}) {
  try {
    const { data } = await api.get('/songs', {
      params: { section, genre, category, language, fullOnly, page, limit },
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
  fullOnly = false,
  page = 1,
  limit = 16,
} = {}) {
  try {
    const { data } = await api.get('/songs/search', {
      params: { q, genre, category, language, fullOnly, page, limit },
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

export async function fetchUploadConfig() {
  try {
    const { data } = await api.get('/songs/custom/config');
    return data || { cloudinaryConfigured: false };
  } catch {
    return { cloudinaryConfigured: false };
  }
}

export async function fetchMyUploadedSongs() {
  const { data } = await api.get('/songs/custom');
  return Array.isArray(data?.songs) ? data.songs : [];
}

export async function createCustomSong(payload) {
  const { data } = await api.post('/songs/custom', payload);
  return data.song;
}

export async function deleteCustomSong(id) {
  await api.delete(`/songs/custom/${encodeURIComponent(id)}`);
}

export async function uploadAudioToCloudinary(file, cloudName, uploadPreset) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/video/upload`,
    { method: 'POST', body: formData }
  );
  if (!res.ok) {
    throw new Error('Cloudinary upload failed. Check your cloud name and unsigned upload preset.');
  }
  const data = await res.json();
  return {
    audioUrl: data.secure_url,
    duration: Number.isFinite(Number(data.duration)) ? Math.round(Number(data.duration)) : 0,
  };
}
