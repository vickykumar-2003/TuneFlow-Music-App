/**
 * TuneFlow's 10 official music categories and how they map to legal provider queries.
 */
export const MUSIC_CATEGORIES = [
  {
    id: 'hindi',
    name: 'Hindi Songs',
    language: 'Hindi',
    query: 'hindi',
    jamendoLang: 'hi',
    jamendoTags: 'indian+pop',
  },
  {
    id: 'punjabi',
    name: 'Punjabi Songs',
    language: 'Punjabi',
    query: 'punjabi',
    jamendoLang: 'pa',
    jamendoTags: 'indian+hiphop',
  },
  {
    id: 'bhojpuri',
    name: 'Bhojpuri Songs',
    language: 'Bhojpuri',
    query: 'bhojpuri',
    jamendoLang: null,
    jamendoTags: 'folk+indian',
  },
  {
    id: 'bollywood',
    name: 'Bollywood Songs',
    language: 'Hindi',
    query: 'bollywood',
    jamendoLang: 'hi',
    jamendoTags: 'soundtrack+indian',
  },
  {
    id: 'romantic',
    name: 'Romantic Songs',
    language: null,
    query: 'romantic hindi',
    jamendoLang: null,
    jamendoTags: 'romantic+chill',
  },
  {
    id: 'sad',
    name: 'Sad Songs',
    language: null,
    query: 'sad hindi',
    jamendoLang: null,
    jamendoTags: 'sad+melancholic',
  },
  {
    id: 'old-classics',
    name: 'Old Classics',
    language: null,
    query: 'old hindi classic',
    jamendoLang: null,
    jamendoTags: 'retro+classical',
  },
  {
    id: 'trending',
    name: 'Trending Songs',
    language: null,
    query: '',
    jamendoLang: null,
    jamendoTags: 'pop+trending',
  },
  {
    id: 'party',
    name: 'Party Songs',
    language: null,
    query: 'party dance punjabi',
    jamendoLang: null,
    jamendoTags: 'dance+party',
  },
  {
    id: 'devotional',
    name: 'Devotional Songs',
    language: 'Hindi',
    query: 'bhajan devotional aarti',
    jamendoLang: null,
    jamendoTags: 'meditation+spiritual',
  },
];

export const LANGUAGE_MAP = {
  hindi: { label: 'Hindi', query: 'hindi', jamendoLang: 'hi' },
  punjabi: { label: 'Punjabi', query: 'punjabi', jamendoLang: 'pa' },
  bhojpuri: { label: 'Bhojpuri', query: 'bhojpuri', jamendoLang: null },
  bollywood: { label: 'Bollywood', query: 'bollywood', jamendoLang: 'hi' },
  english: { label: 'English', query: '', jamendoLang: 'en' },
};

export function findCategoryConfig(categoryOrGenre) {
  if (!categoryOrGenre) return null;
  const key = String(categoryOrGenre).trim().toLowerCase();
  return (
    MUSIC_CATEGORIES.find(
      (cat) => cat.id === key || cat.name.toLowerCase() === key
    ) || null
  );
}

export function findLanguageConfig(language) {
  if (!language) return null;
  const key = String(language).trim().toLowerCase();
  return LANGUAGE_MAP[key] || null;
}
