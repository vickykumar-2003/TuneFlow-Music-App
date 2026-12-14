import axios from 'axios';
import { normalizeTrack } from './providerBase.js';
import { findCategoryConfig, findLanguageConfig } from './categoryConfig.js';
import {
  extractReleaseYear,
  matchesYearFilter,
  parseSearchInput,
} from './searchQueryParser.js';

const IA_SEARCH_URL = 'https://archive.org/advancedsearch.php';
const IA_META_URL = 'https://archive.org/metadata';
const REQUEST_TIMEOUT = 7000;

/**
 * Restricts queries strictly to public-domain and Creative Commons open audio collections
 * on Internet Archive so only verified legal recordings are returned.
 */
function sanitizeLuceneTerm(input) {
  return String(input || '')
    .replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildLegalQuery({
  query = '',
  genre = '',
  category = '',
  language = '',
  parsed = null,
}) {
  const legalScope =
    'mediatype:audio AND (licenseurl:*creativecommons.org* OR licenseurl:*publicdomain* OR collection:netlabels OR collection:opensource_audio)';

  const p = parsed || parseSearchInput({ query, category, genre, language });
  const catCfg = findCategoryConfig(p.category || category || genre);
  const langCfg = findLanguageConfig(p.language || language);

  const terms = [];
  const safeQuery = sanitizeLuceneTerm(p.cleanQuery);
  if (safeQuery) {
    terms.push(`(title:(${safeQuery}) OR creator:(${safeQuery}) OR subject:(${safeQuery}))`);
  }

  const categoryTerm = sanitizeLuceneTerm(!safeQuery ? catCfg?.query || genre : '');
  if (categoryTerm && categoryTerm.toLowerCase() !== 'all') {
    terms.push(`(subject:(${categoryTerm}) OR title:(${categoryTerm}))`);
  }

  const langTerm = sanitizeLuceneTerm(!safeQuery ? langCfg?.query || language : '');
  if (langTerm && langTerm.toLowerCase() !== 'all') {
    terms.push(`(subject:(${langTerm}) OR title:(${langTerm}) OR language:(${langTerm}))`);
  }

  if (p.year) {
    terms.push(`year:${p.year}`);
  } else if (p.yearRange) {
    terms.push(`year:[${p.yearRange.from} TO ${p.yearRange.to}]`);
  }

  return terms.length > 0 ? `${legalScope} AND ${terms.join(' AND ')}` : legalScope;
}

function formatLicenseLabel(licenseUrl, collection) {
  if (licenseUrl) {
    if (licenseUrl.includes('publicdomain') || licenseUrl.includes('zero')) {
      return 'Public Domain';
    }
    if (licenseUrl.includes('creativecommons.org')) {
      const match = licenseUrl.match(/licenses\/([^/]+)/i);
      return match ? `CC ${match[1].toUpperCase()}` : 'Creative Commons';
    }
  }
  if (Array.isArray(collection) && collection.includes('netlabels')) {
    return 'Creative Commons (Netlabels)';
  }
  return 'Open Archive License';
}

function pickPlayableMp3File(files = []) {
  // Prefer VBR MP3 or standard MP3 files with valid filenames
  const mp3Candidates = files.filter((file) => {
    const name = String(file.name || '').toLowerCase();
    const format = String(file.format || '').toLowerCase();
    return (
      (name.endsWith('.mp3') || format.includes('mp3')) &&
      !name.includes('_64kb') &&
      !file.private
    );
  });

  if (mp3Candidates.length > 0) return mp3Candidates[0];

  // Fallback to OGG Vorbis if no MP3 exists
  return files.find(
    (file) => String(file.name || '').toLowerCase().endsWith('.ogg') && !file.private
  );
}

async function resolveItemTracks(
  identifier,
  fallbackDoc = {},
  maxTracksPerItem = 2,
  fallbackLanguage = null
) {
  const { data } = await axios.get(`${IA_META_URL}/${encodeURIComponent(identifier)}`, {
    timeout: REQUEST_TIMEOUT,
  });

  if (!data || data.is_dark || data.noindex || data.metadata?.['access-restricted-item'] === 'true') {
    return [];
  }

  const server = data.d1 || data.d2;
  const dir = data.dir;
  if (!server || !dir || !Array.isArray(data.files)) return [];

  const meta = data.metadata || {};
  const licenseUrl = meta.licenseurl || fallbackDoc.licenseurl || null;
  const collection = meta.collection || fallbackDoc.collection || [];
  const license = formatLicenseLabel(licenseUrl, collection);

  const mp3Files = data.files
    .filter((file) => {
      const name = String(file.name || '').toLowerCase();
      return (name.endsWith('.mp3') || name.endsWith('.ogg')) && !file.private;
    })
    .slice(0, maxTracksPerItem);

  const preferred = mp3Files.length > 0 ? mp3Files : [pickPlayableMp3File(data.files)].filter(Boolean);

  return preferred.map((file, idx) => {
    const encodedPath = file.name
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const audioUrl = `https://${server}${dir}/${encodedPath}`;
    const trackTitle = file.title || meta.title || fallbackDoc.title || identifier;
    const artist =
      file.artist ||
      file.creator ||
      (Array.isArray(meta.creator) ? meta.creator[0] : meta.creator) ||
      (Array.isArray(fallbackDoc.creator) ? fallbackDoc.creator[0] : fallbackDoc.creator) ||
      'Archive Contributor';

    return normalizeTrack({
      id: `ia_${identifier}_${idx}`,
      title: String(trackTitle),
      artist: String(artist),
      album: String(file.album || meta.title || 'Internet Archive'),
      coverImage: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      audioUrl,
      duration: Number(file.length) || 0,
      genre: Array.isArray(meta.subject) ? meta.subject[0] : meta.subject || 'Open Archive',
      language:
        fallbackLanguage ||
        (Array.isArray(meta.language) ? meta.language[0] : meta.language) ||
        null,
      releaseYear: extractReleaseYear(meta.year || meta.date || fallbackDoc.year),
      streamType: 'full',
      isPlayable: true,
      source: 'Internet Archive',
      license,
      licenseUrl,
      attribution: `${artist} · ${license} (Internet Archive)`,
      externalUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
    });
  });
}

export const internetArchiveProvider = {
  id: 'internet-archive',
  name: 'Internet Archive',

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
    sort = 'downloads desc',
  } = {}) {
    const parsed = parseSearchInput({ query, category, genre, language });
    const rows = Math.min(Math.max(Number(limit) || 10, 1), 15);
    const catCfg = findCategoryConfig(parsed.category || category || genre);
    const langCfg = findLanguageConfig(parsed.language || language);
    const resolvedLanguage = langCfg?.label || catCfg?.language || null;
    const q = buildLegalQuery({ query, genre, category, language, parsed });

    const searchParams = new URLSearchParams({
      q,
      rows: String(rows),
      page: String(Math.max(Number(page) || 1, 1)),
      output: 'json',
    });
    ['identifier', 'title', 'creator', 'licenseurl', 'collection', 'year'].forEach((field) =>
      searchParams.append('fl[]', field)
    );
    searchParams.append('sort[]', parsed.isLatest ? 'publicdate desc' : sort);

    const { data } = await axios.get(`${IA_SEARCH_URL}?${searchParams.toString()}`, {
      timeout: REQUEST_TIMEOUT,
    });

    const docs = data?.response?.docs || [];
    if (docs.length === 0) return [];

    // Resolve metadata for top items in parallel to get real verified MP3 stream URLs
    const settled = await Promise.allSettled(
      docs.slice(0, 8).map((doc) => resolveItemTracks(doc.identifier, doc, 1, resolvedLanguage))
    );

    let tracks = [];
    for (const res of settled) {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        tracks.push(...res.value);
      }
    }
    if (parsed.year || parsed.yearRange) {
      tracks = tracks.filter((t) => matchesYearFilter(t, parsed));
    }
    return tracks.slice(0, rows);
  },

  async getDiscovery({
    section = 'trending',
    genre = '',
    category = '',
    language = '',
    page = 1,
    limit = 8,
  } = {}) {
    const sortMap = {
      trending: 'downloads desc',
      new: 'publicdate desc',
      recommended: 'avg_rating desc',
    };
    return this.search({
      genre,
      category,
      language,
      page,
      limit,
      sort: sortMap[section] || 'downloads desc',
    });
  },

  async getTrackById(rawId) {
    // Id format: ia_<identifier>_<idx>
    const match = String(rawId).match(/^ia_(.+)_(\d+)$/);
    if (!match) return null;
    const [, identifier, idxStr] = match;
    const tracks = await resolveItemTracks(identifier, {}, Number(idxStr) + 1);
    return tracks[Number(idxStr)] || null;
  },
};
