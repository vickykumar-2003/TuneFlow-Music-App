import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns service status and providers', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'tuneflow-api');
  assert.ok(Array.isArray(body.providers));
});

test('GET /api/unknown-route returns 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/unknown-route`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.match(body.message, /Route not found/);
});

test('GET /api/songs/categories returns all 10 music categories', async () => {
  const res = await fetch(`${baseUrl}/api/songs/categories`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.categories));
  assert.equal(body.categories.length, 10);
});

test('GET /api/songs?page=0 returns 400 validation error', async () => {
  const res = await fetch(`${baseUrl}/api/songs?page=0`);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.message, /page/i);
});

test('POST /api/auth/register rejects empty payload with 400', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test('Protected endpoints reject unauthenticated requests (401 or 503 if DB offline)', async () => {
  for (const path of ['/api/auth/me', '/api/playlists', '/api/favourites', '/api/history', '/api/songs/custom']) {
    const res = await fetch(`${baseUrl}${path}`);
    assert.ok(
      res.status === 401 || res.status === 503,
      `Expected 401 or 503 for ${path}, got ${res.status}`
    );
  }
});

test('CORS blocks untrusted origins', async () => {
  const res = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://evil-untrusted-origin.example' },
  });
  assert.equal(res.status, 403);
});
