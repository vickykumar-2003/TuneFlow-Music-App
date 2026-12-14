import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatDuration, getTimeGreeting } from '../src/utils/formatTime.js';
import { GENRES, LANGUAGES } from '../src/utils/genres.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('formatDuration formats seconds cleanly into mm:ss', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(205), '3:25');
  assert.equal(formatDuration(-5), '0:00');
  assert.equal(formatDuration(NaN), '0:00');
});

test('getTimeGreeting returns a valid greeting string', () => {
  const greeting = getTimeGreeting();
  assert.ok(['Good morning', 'Good afternoon', 'Good evening'].includes(greeting));
});

test('GENRES provides all 10 TuneFlow categories and LANGUAGES filters', () => {
  assert.equal(GENRES.length, 10);
  const names = GENRES.map((g) => g.name);
  for (const required of [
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
  ]) {
    assert.ok(names.includes(required), `Missing category: ${required}`);
  }
  assert.ok(LANGUAGES.some((l) => l.id === 'Hindi'));
  assert.ok(LANGUAGES.some((l) => l.id === 'Punjabi'));
  assert.ok(LANGUAGES.some((l) => l.id === 'Bhojpuri'));
});

test('Service Worker enforces strict bypass for private APIs and audio streams', () => {
  const swPath = path.resolve(__dirname, '../public/sw.js');
  const swContent = fs.readFileSync(swPath, 'utf8');

  assert.match(swContent, /url\.pathname\.startsWith\('\/api'\)/);
  assert.match(swContent, /request\.headers\.has\('authorization'\)/);
  assert.match(swContent, /request\.method !== 'GET'/);
  assert.match(swContent, /networkRes\.status === 200/);
});
