import axios from 'axios';
import { normalizeTrack } from './providerBase.js';
import {
  extractReleaseYear,
  matchesYearFilter,
  parseSearchInput,
} from './searchQueryParser.js';

const MB_RECORDING_URL = 'https://musicbrainz.org/ws/2/recording';
const MB_HEADERS = {
  'User-Agent': 'TuneFlow/1.0.0 (https://github.com/tuneflow)',
  Accept: 'application/json',
};
const REQUEST_TIMEOUT = 7000;

function sanitizeMbValue(str) {
  return String(str || '').replace(/["\\]/g, ' ').trim();
}

function mapRecording(rec, fallbackLanguage = null) {
  const artist =
    rec['artist-credit']
      ?.map((ac) => ac.name || ac.artist?.name)
      .filter(Boolean)
      .join(', ') || 'Unknown Artist';

  const firstRelease = rec.releases?.[0];
  const releaseYear = extractReleaseYear(
    rec['first-release-date'] || firstRelease?.date
  );
  const tagName = rec.tags?.[0]?.name || 'Music';

  return normalizeTrack({
    id: `mb_${rec.id}`,
    title: rec.title,
    artist,
    album: firstRelease?.title || 'Single',
    coverImage: null,
    audioUrl: null,
    duration: rec.length ? Math.round(rec.length / 1000) : 0,
    genre: tagName,
    language: fallbackLanguage,
    releaseYear,
    streamType: 'metadata',
    isPlayable: false,
    source: 'MusicBrainz',
    license: 'Metadata Only (MusicBrainz CC0)',
    licenseUrl: `https://musicbrainz.org/recording/${rec.id}`,
    attribution: `${artist} · MusicBrainz Open Metadata`,
    externalUrl: `https://musicbrainz.org/recording/${rec.id}`,
  });
}

export const musicBrainzProvider = {
  id: 'musicbrainz',
  name: 'MusicBrainz',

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
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * safeLimit;

    const clauses = [];
    const safeTerm = sanitizeMbValue(parsed.cleanQuery);
    if (safeTerm) {
      clauses.push(`(recording:"${safeTerm}" OR artist:"${safeTerm}" OR release:"${safeTerm}")`);
    }

    if (parsed.year) {
      clauses.push(`date:${parsed.year}`);
    } else if (parsed.yearRange) {
      clauses.push(`date:[${parsed.yearRange.from} TO ${parsed.yearRange.to}]`);
    }

    if (clauses.length === 0) return [];

    const { data } = await axios.get(MB_RECORDING_URL, {
      timeout: REQUEST_TIMEOUT,
      headers: MB_HEADERS,
      params: {
        query: clauses.join(' AND '),
        fmt: 'json',
        limit: safeLimit,
        offset,
      },
    });

    const recordings = Array.isArray(data?.recordings) ? data.recordings : [];
    const mapped = recordings
      .filter((r) => Boolean(r?.id && r?.title))
      .map((r) => mapRecording(r, parsed.language));

    return parsed.year || parsed.yearRange
      ? mapped.filter((track) => matchesYearFilter(track, parsed))
      : mapped;
  },

  async getDiscovery() {
    return [];
  },

  async getTrackById(rawId) {
    const match = String(rawId).match(/^mb_(.+)$/);
    if (!match) return null;
    const { data } = await axios.get(`${MB_RECORDING_URL}/${encodeURIComponent(match[1])}`, {
      timeout: REQUEST_TIMEOUT,
      headers: MB_HEADERS,
      params: { fmt: 'json', inc: 'artists+releases' },
    });
    return data?.id ? mapRecording(data) : null;
  },
};
