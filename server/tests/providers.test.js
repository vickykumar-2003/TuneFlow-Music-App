import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTrack } from '../services/providers/providerBase.js';
import {
  MUSIC_CATEGORIES,
  findCategoryConfig,
  findLanguageConfig,
} from '../services/providers/categoryConfig.js';
import {
  getCategories,
  getProviderStatuses,
  registerProvider,
} from '../services/musicProviderService.js';

test('normalizeTrack populates defaults, language, and attribution', () => {
  const track = normalizeTrack({
    id: 'test-1',
    title: '  Ocean Breeze  ',
    artist: '  K. Sound  ',
    audioUrl: 'https://example.org/ocean.mp3',
    duration: '185.7',
    language: 'Hindi',
    source: 'Internet Archive',
    license: 'CC BY 4.0',
  });

  assert.equal(track.id, 'test-1');
  assert.equal(track.title, 'Ocean Breeze');
  assert.equal(track.artist, 'K. Sound');
  assert.equal(track.album, 'Single');
  assert.equal(track.duration, 186);
  assert.equal(track.language, 'Hindi');
  assert.equal(track.source, 'Internet Archive');
  assert.equal(track.license, 'CC BY 4.0');
});

test('getProviderStatuses includes iTunes, Audius, Jamendo, Internet Archive, and MusicBrainz', () => {
  const statuses = getProviderStatuses();
  const ids = statuses.map((s) => s.id);
  assert.ok(ids.includes('itunes'));
  assert.ok(ids.includes('audius'));
  assert.ok(ids.includes('jamendo'));
  assert.ok(ids.includes('internet-archive'));
  assert.ok(ids.includes('musicbrainz'));
});

test('MUSIC_CATEGORIES includes all 10 TuneFlow categories', () => {
  const names = getCategories().map((c) => c.name);
  const expected = [
    'Hindi Songs',
    'Punjabi Songs',
    'Bhojpuri Songs',
    'Bollywood Songs',
    'Romantic Songs',
    'Sad Songs',
    'Old Classics',
    'Trending Songs',
    'Party Songs',
    'Devotional Songs',
  ];
  assert.equal(MUSIC_CATEGORIES.length, 10);
  for (const label of expected) {
    assert.ok(names.includes(label), `Missing category: ${label}`);
  }
  assert.equal(findCategoryConfig('punjabi')?.language, 'Punjabi');
  assert.equal(findLanguageConfig('hindi')?.jamendoLang, 'hi');
});

test('registerProvider validates adapter interface', () => {
  assert.throws(() => registerProvider({}), /Invalid music provider adapter/);
});
