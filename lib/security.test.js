import test from 'node:test';
import assert from 'node:assert/strict';
import { HttpError, readJson, checkOrigin, sanitizeProfile, requireSecret } from './security.js';
import { createLimiter, memoryStore } from './limiter.js';

const req = (body, headers = {}) =>
  new Request('https://fitcheck.test/api/x', { method: 'POST', body, headers: { host: 'fitcheck.test', ...headers } });

test('unknown profile fields are dropped', () => {
  const out = sanitizeProfile({ name: ' Me ', height: 170, passwordHash: 'x', _id: 'abc', chest: '96' });
  assert.deepEqual(out, { name: 'Me', height: 170, chest: 96 });
});

test('out-of-range and non-numeric measurements are rejected', () => {
  assert.throws(() => sanitizeProfile({ height: 900 }), HttpError);
  assert.throws(() => sanitizeProfile({ waist: 'wide' }), HttpError);
  assert.throws(() => sanitizeProfile({ gender: 'other' }), HttpError);
  assert.throws(() => sanitizeProfile(null), HttpError);
});

test('bad JSON and oversized bodies give 400', async () => {
  await assert.rejects(readJson(req('{nope')), { status: 400 });
  await assert.rejects(readJson(req('[1]')), { status: 400 });
  await assert.rejects(readJson(req(JSON.stringify({ a: 'x'.repeat(11000) }))), { status: 400 });
  assert.deepEqual(await readJson(req('{"a":1}')), { a: 1 });
});

test('cross-origin writes are refused', () => {
  assert.throws(() => checkOrigin(req('{}', { origin: 'https://evil.example' })), { status: 403 });
  assert.throws(() => checkOrigin(req('{}', { origin: 'null' })), { status: 403 });
  checkOrigin(req('{}', { origin: 'https://fitcheck.test' }));
  checkOrigin(req('{}'));
});

test('production refuses weak or placeholder secrets', () => {
  assert.throws(() => requireSecret({ NODE_ENV: 'production' }));
  assert.throws(() => requireSecret({ NODE_ENV: 'production', JWT_SECRET: 'fitcheck-dev-secret-change-me' }));
  assert.throws(() => requireSecret({ NODE_ENV: 'production', JWT_SECRET: 'short' }));
  assert.equal(requireSecret({ NODE_ENV: 'production', JWT_SECRET: 'k'.repeat(32) }), 'k'.repeat(32));
  assert.equal(requireSecret({ NODE_ENV: 'development', JWT_SECRET: 'dev' }), 'dev');
});

test('the 11th attempt inside the window is refused, later windows reset', async () => {
  let now = 0;
  const allow = createLimiter(memoryStore(() => now), { max: 10, windowMs: 1000 });
  for (let i = 0; i < 10; i++) assert.equal(await allow('a'), true);
  assert.equal(await allow('a'), false);
  assert.equal(await allow('b'), true);
  now = 1001;
  assert.equal(await allow('a'), true);
});
