import { findCategoryConfig, findLanguageConfig } from './categoryConfig.js';

const FILLER_WORDS = new Set([
  'song',
  'songs',
  'music',
  'track',
  'tracks',
  'hits',
  'hit',
  'collection',
  'mp3',
  'audio',
  'all',
]);

const LANGUAGE_ALIASES = {
  hindi: 'Hindi',
  bollywood: 'Hindi',
  punjabi: 'Punjabi',
  bhojpuri: 'Bhojpuri',
  english: 'English',
};

const CATEGORY_ALIASES = {
  hindi: 'hindi',
  punjabi: 'punjabi',
  bhojpuri: 'bhojpuri',
  bollywood: 'bollywood',
  romantic: 'romantic',
  sad: 'sad',
  party: 'party',
  devotional: 'devotional',
  bhajan: 'devotional',
  classics: 'old-classics',
  classic: 'old-classics',
  'old classics': 'old-classics',
  trending: 'trending',
};

/**
 * Extracts a 4-digit release year from an ISO date string or numeric input.
 * Returns null if missing or invalid (never guesses a year).
 */
export function extractReleaseYear(rawDate) {
  if (rawDate === null || rawDate === undefined || rawDate === '') return null;
  const match = String(rawDate).match(/\b(19\d{2}|20\d{2})\b/);
  if (!match) return null;
  const year = Number(match[1]);
  const maxAllowed = new Date().getFullYear() + 1;
  return year >= 1900 && year <= maxAllowed ? year : null;
}

/**
 * Parses a raw user search string + optional category/language filters into
 * structured search criteria without losing partial words or multi-word names.
 */
export function parseSearchInput({
  query = '',
  category = '',
  genre = '',
  language = '',
} = {}) {
  const normalizedRaw = String(query || '')
    .trim()
    .replace(/\s+/g, ' ');
  const lower = normalizedRaw.toLowerCase();

  let year = null;
  let yearRange = null;
  let isLatest = false;
  let detectedLanguage = findLanguageConfig(language)?.label || null;
  let detectedCategory = findCategoryConfig(category || genre)?.id || null;

  // Match decade tokens like "1990s", "2000s", "90s", "80s"
  const fullDecadeMatch = lower.match(/\b(19\d0|20\d0)s\b/);
  const shortDecadeMatch = lower.match(/\b([5-9]0)s\b/);

  if (fullDecadeMatch) {
    const startYear = Number(fullDecadeMatch[1]);
    yearRange = { from: startYear, to: startYear + 9 };
  } else if (shortDecadeMatch) {
    const startYear = 1900 + Number(shortDecadeMatch[1]);
    yearRange = { from: startYear, to: startYear + 9 };
  } else {
    // Match exact 4-digit year like "1999", "2010", "2020" — unless query is purely a numeric song title like "295"
    const exactYearMatch = lower.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
    if (exactYearMatch) {
      year = Number(exactYearMatch[1]);
    }
  }

  if (/\b(latest|newest|new releases?)\b/i.test(lower)) {
    isLatest = true;
  }

  // Detect category phrases like "old classics"
  for (const [phrase, catId] of Object.entries(CATEGORY_ALIASES)) {
    if (phrase.includes(' ') && lower.includes(phrase)) {
      detectedCategory = detectedCategory || catId;
    }
  }

  // Tokenize and remove year/decade/filler noise for cleaner API matching
  const rawTokens = lower.split(' ').filter(Boolean);
  const meaningfulTokens = [];

  for (const token of rawTokens) {
    if (FILLER_WORDS.has(token)) continue;
    if (fullDecadeMatch && token === `${fullDecadeMatch[1]}s`) continue;
    if (shortDecadeMatch && token === `${shortDecadeMatch[1]}s`) continue;
    if (year && token === String(year)) continue;
    if (token === 'latest' || token === 'newest') continue;

    if (!detectedLanguage && LANGUAGE_ALIASES[token]) {
      detectedLanguage = LANGUAGE_ALIASES[token];
    }
    if (!detectedCategory && CATEGORY_ALIASES[token]) {
      detectedCategory = CATEGORY_ALIASES[token];
    }

    meaningfulTokens.push(token);
  }

  const cleanQuery = meaningfulTokens.join(' ').trim();

  return {
    rawQuery: normalizedRaw,
    cleanQuery,
    tokens: meaningfulTokens,
    year,
    yearRange,
    isLatest,
    language: detectedLanguage,
    category: detectedCategory,
  };
}

/**
 * Checks whether a normalized track matches requested year/decade filters.
 * Never assumes a release year if metadata is missing.
 */
export function matchesYearFilter(track, parsed) {
  if (!parsed?.year && !parsed?.yearRange) return true;
  const trackYear = track?.releaseYear;
  if (!Number.isInteger(trackYear)) return false;

  if (parsed.year) return trackYear === parsed.year;
  if (parsed.yearRange) {
    return trackYear >= parsed.yearRange.from && trackYear <= parsed.yearRange.to;
  }
  return true;
}
