import axios from 'axios';
import { normalizeTrack } from './providerBase.js';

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

function mapJamendoTrack(track) {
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

  async search({ query = '', genre = '', page = 1, limit = 10, order = 'popularity_total' } = {}) {
    const clientId = getClientId();
    if (!clientId) return [];

    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 30);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const params = {
      client_id: clientId,
      format: 'json',
      audioformat: 'mp32',
      include: 'musicinfo',
      limit: safeLimit,
      offset,
      order,
    };

    if (query.trim()) params.namesearch = query.trim();
    if (genre.trim() && genre.trim().toLowerCase() !== 'all') {
      params.fuzzytags = genre.trim().toLowerCase();
    }

    const { data } = await axios.get(`${JAMENDO_API_URL}/tracks/`, {
      timeout: REQUEST_TIMEOUT,
      params,
    });

    const results = data?.results || [];
    return results.filter((t) => Boolean(t.audio)).map(mapJamendoTrack);
  },

  async getDiscovery({ section = 'trending', genre = '', page = 1, limit = 8 } = {}) {
    const orderMap = {
      trending: 'popularity_total',
      new: 'releasedate_desc',
      recommended: 'popularity_week',
    };
    return this.search({
      genre,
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
