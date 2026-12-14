import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizePagination,
  requireBodyFields,
} from '../middleware/validateMiddleware.js';
import { ApiError, errorHandler } from '../middleware/errorMiddleware.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('sanitizePagination accepts valid page, limit, and q', () => {
  const req = { query: { page: '2', limit: '10', q: 'ambient' } };
  let receivedErr = null;
  sanitizePagination(req, {}, (err) => {
    receivedErr = err;
  });

  assert.equal(receivedErr, undefined);
  assert.equal(req.query.page, 2);
  assert.equal(req.query.limit, 10);
});

test('sanitizePagination rejects out-of-range page and limit', () => {
  const badPageReq = { query: { page: '0' } };
  let err1 = null;
  sanitizePagination(badPageReq, {}, (err) => {
    err1 = err;
  });
  assert.ok(err1 instanceof ApiError);
  assert.equal(err1.status, 400);

  const badLimitReq = { query: { limit: '100' } };
  let err2 = null;
  sanitizePagination(badLimitReq, {}, (err) => {
    err2 = err;
  });
  assert.ok(err2 instanceof ApiError);
  assert.equal(err2.status, 400);
});

test('requireBodyFields rejects missing fields with 400 ApiError', () => {
  const middleware = requireBodyFields(['name', 'email']);
  const req = { body: { name: 'Alex', email: '   ' } };
  let receivedErr = null;

  middleware(req, {}, (err) => {
    receivedErr = err;
  });

  assert.ok(receivedErr instanceof ApiError);
  assert.equal(receivedErr.status, 400);
  assert.match(receivedErr.message, /email/);
});

test('errorHandler maps Mongo duplicate key (11000) to 409 Conflict', () => {
  const res = createMockRes();
  errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, res, () => {});
  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /email/i);
});

test('errorHandler maps CastError to 400 Bad Request', () => {
  const res = createMockRes();
  errorHandler({ name: 'CastError' }, {}, res, () => {});
  assert.equal(res.statusCode, 400);
});
