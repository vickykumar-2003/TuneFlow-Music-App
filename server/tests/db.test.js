import test from 'node:test';
import assert from 'node:assert/strict';
import { validateMongoUriFormat } from '../config/env.js';

test('validateMongoUriFormat rejects empty and non-mongodb URIs', () => {
  assert.equal(validateMongoUriFormat('').valid, false);
  assert.equal(validateMongoUriFormat('https://example.com').valid, false);
});

test('validateMongoUriFormat detects angle-bracket wrapped passwords without leaking credentials', () => {
  const result = validateMongoUriFormat(
    'mongodb+srv://demo_user:<secretPass123>@cluster0.example.mongodb.net/tuneflow'
  );
  assert.equal(result.valid, false);
  assert.match(result.reason, /angle brackets/i);
  assert.doesNotMatch(result.reason, /secretPass123/);
});

test('validateMongoUriFormat accepts valid Atlas SRV and local URIs', () => {
  const srv = validateMongoUriFormat(
    'mongodb+srv://demo_user:secretPass123@cluster0.example.mongodb.net/tuneflow?retryWrites=true&w=majority'
  );
  assert.equal(srv.valid, true);
  assert.equal(srv.hostname, 'cluster0.example.mongodb.net');
  assert.equal(srv.dbName, 'tuneflow');

  const local = validateMongoUriFormat('mongodb://localhost:27017/tuneflow');
  assert.equal(local.valid, true);
  assert.equal(local.dbName, 'tuneflow');
});
