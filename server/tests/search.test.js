import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractReleaseYear,
  matchesYearFilter,
  parseSearchInput,
} from '../services/providers/searchQueryParser.js';
import {
  dedupeTracks,
  scoreTrackRelevance,
} from '../services/musicProviderService.js';

test('parseSearchInput handles uppercase, extra spaces, and singer/song queries', () => {
  const p1 = parseSearchInput({ query: '  aRiJiT   sInGh  ' });
  assert.equal(p1.cleanQuery, 'arijit singh');
  assert.equal(p1.year, null);

  const p2 = parseSearchInput({ query: '  Tum   Hi Ho ' });
  assert.equal(p2.cleanQuery, 'tum hi ho');

  const p3 = parseSearchInput({ query: '295' });
  assert.equal(p3.cleanQuery, '295');
  assert.equal(p3.year, null);
});

test('parseSearchInput extracts exact years, decades, and language/category terms', () => {
  const y1999 = parseSearchInput({ query: '1999 Songs' });
  assert.equal(y1999.year, 1999);
  assert.equal(y1999.cleanQuery, '');

  const d1990s = parseSearchInput({ query: '1990s Songs' });
  assert.deepEqual(d1990s.yearRange, { from: 1990, to: 1999 });

  const bhojpuri = parseSearchInput({ query: 'Bhojpuri Songs' });
  assert.equal(bhojpuri.language, 'Bhojpuri');
  assert.equal(bhojpuri.category, 'bhojpuri');

  const punjabi = parseSearchInput({ query: 'Punjabi Songs' });
  assert.equal(punjabi.language, 'Punjabi');
  assert.equal(punjabi.category, 'punjabi');

  const latest = parseSearchInput({ query: 'Latest Songs' });
  assert.equal(latest.isLatest, true);
});

test('extractReleaseYear and matchesYearFilter never assume missing years', () => {
  assert.equal(extractReleaseYear('2013-04-05T00:00:00Z'), 2013);
  assert.equal(extractReleaseYear('1999'), 1999);
  assert.equal(extractReleaseYear(null), null);
  assert.equal(extractReleaseYear(''), null);

  const parsed1999 = parseSearchInput({ query: '1999 Songs' });
  assert.equal(matchesYearFilter({ releaseYear: 1999 }, parsed1999), true);
  assert.equal(matchesYearFilter({ releaseYear: 2020 }, parsed1999), false);
  assert.equal(matchesYearFilter({ releaseYear: null }, parsed1999), false);
});

test('dedupeTracks removes duplicates and prefers playable tracks with artwork', () => {
  const input = [
    {
      id: 'mb_1',
      title: 'Tum Hi Ho',
      artist: 'Arijit Singh',
      isPlayable: false,
      streamType: 'metadata',
      coverImage: null,
      releaseYear: 2013,
    },
    {
      id: 'itu_1',
      title: 'Tum Hi Ho (From "Aashiqui 2")',
      artist: 'Arijit Singh',
      isPlayable: true,
      streamType: 'preview',
      coverImage: 'https://example.com/art.jpg',
      releaseYear: 2013,
    },
  ];

  const deduped = dedupeTracks(input);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, 'itu_1');
});

test('scoreTrackRelevance ranks exact song and singer matches highest', () => {
  const parsed = parseSearchInput({ query: 'Tum Hi Ho' });
  const exact = {
    title: 'Tum Hi Ho',
    artist: 'Arijit Singh',
    album: 'Aashiqui 2',
    isPlayable: true,
    streamType: 'preview',
  };
  const partial = {
    title: 'Tum Hi Ho Remix',
    artist: 'DJ X',
    album: 'Mixes',
    isPlayable: true,
    streamType: 'preview',
  };

  assert.ok(scoreTrackRelevance(exact, parsed) > scoreTrackRelevance(partial, parsed));
});

test('scoreTrackRelevance ranks full-length streams higher than 30s previews when match is equal', () => {
  const parsed = parseSearchInput({ query: 'Ocean' });
  const fullTrack = {
    title: 'Ocean Waves',
    artist: 'Artist A',
    album: 'Single',
    isPlayable: true,
    streamType: 'full',
  };
  const previewTrack = {
    title: 'Ocean Waves',
    artist: 'Artist B',
    album: 'Single',
    isPlayable: true,
    streamType: 'preview',
  };

  assert.ok(scoreTrackRelevance(fullTrack, parsed) > scoreTrackRelevance(previewTrack, parsed));
});
