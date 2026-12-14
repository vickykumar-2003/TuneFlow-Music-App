import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTrack } from '../services/providers/providerBase.js';
import {
  getProviderStatuses,
  registerProvider,
} from '../services/musicProviderService.js';

test('normalizeTrack populates defaults and preserves attribution', () => {
  const track = normalizeTrack({
    id: 'test-1',
    title: '  Ocean Breeze  ',
    artist: '  K. Sound  ',
    audioUrl: 'https://example.org/ocean.mp3',
    duration: '185.7',
    source: 'Internet Archive',
    license: 'CC BY 4.0',
  });

  assert.equal(track.id, 'test-1');
  assert.equal(track.title, 'Ocean Breeze');
  assert.equal(track.artist, 'K. Sound');
  assert.equal(track.album, 'Single');
  assert.equal(track.duration, 186);
  assert.equal(track.source, 'Internet Archive');
  assert.equal(track.license, 'CC BY 4.0');
});

test('getProviderStatuses includes Jamendo and Internet Archive', () => {
  const statuses = getProviderStatuses();
  const ids = statuses.map((s) => s.id);
  assert.ok(ids.includes('jamendo'));
  assert.ok(ids.includes('internet-archive'));
});

test('registerProvider validates adapter interface', () => {
  assert.throws(() => registerProvider({}), /Invalid music provider adapter/);
});
