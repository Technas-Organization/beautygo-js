import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BeautyGoError, createBeautyGo } from '../src/index.js';
import { createBeautyGoServer } from '../src/server.js';

const KEY = 'bgo_pk_' + 'k'.repeat(32);
const SECRET = 'bgs_' + 's'.repeat(43);
const API = 'https://api.example';

function fake(answers) {
  const calls = [];
  const queue = [...answers];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const [status, body] = queue.length > 1 ? queue.shift() : queue[0];
    return { ok: status >= 200 && status < 300, status, json: async () => body, headers: { get: () => null } };
  };
  return { fetch, calls };
}

const SLOT = { upload_url: 'https://storage.example/put?X-Amz-Signature=x', object_key: 'bg/a.jpg', id: 'img1', method: 'PUT' };
const PUBLISHED = { id: 'img1', url: 'https://media.example/a.jpg', description: 'Box braids', service_ids: ['s1'] };

test('upload: an address, the bytes straight to the storage, then the photo published', async () => {
  const { fetch, calls } = fake([[200, SLOT], [200, null], [200, PUBLISHED]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  const photo = await server.portfolio.upload(new Uint8Array([1, 2, 3]), {
    contentType: 'image/jpeg', description: 'Box braids', serviceIds: ['s1'],
  });
  assert.deepEqual(photo, { id: 'img1', url: 'https://media.example/a.jpg', description: 'Box braids', serviceIds: ['s1'] });
  assert.equal(calls[0].url, `${API}/v1/site/portfolio/upload-url`);
  assert.deepEqual(JSON.parse(calls[0].init.body),
    { ext: '.jpg', content_type: 'image/jpeg', description: 'Box braids', service_ids: ['s1'] });
  assert.equal(calls[0].init.headers['X-BeautyGo-Secret'], SECRET);
  // The bytes go to the signed address, WITHOUT the secret key.
  assert.equal(calls[1].url, SLOT.upload_url);
  assert.equal(calls[1].init.method, 'PUT');
  assert.equal(calls[1].init.headers['X-BeautyGo-Secret'], undefined);
  assert.equal(calls[2].url, `${API}/v1/site/portfolio/confirm`);
  assert.deepEqual(JSON.parse(calls[2].init.body), { object_key: 'bg/a.jpg', file_size: 3 });
  for (const c of calls) assert.ok(!c.url.includes(SECRET));
});

test('the plan limit: an explicit error with limit, used and plan, and nothing sent', async () => {
  const { fetch, calls } = fake([[409, {
    code: 'quota_du_portfolio_atteint', message: 'limit reached', limit: 30, used: 30, plan: 'essentiel',
  }]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  await assert.rejects(
    () => server.portfolio.upload(new Uint8Array([1]), { contentType: 'image/png' }),
    (e) => e instanceof BeautyGoError && e.status === 409 && e.code === 'quota_du_portfolio_atteint'
      && e.limit === 30 && e.used === 30 && e.plan === 'essentiel',
  );
  assert.equal(calls.length, 1);
});

test('after a downgrade: removing works, the quota still says no', async () => {
  const { fetch, calls } = fake([[200, { removed: true }], [200, { limit: 10, used: 44, plan: 'free', can_add: false }]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  assert.equal(await server.portfolio.remove('img1'), true);
  assert.equal(calls[0].init.method, 'DELETE');
  assert.equal(calls[0].url, `${API}/v1/site/portfolio/img1`);
  assert.deepEqual(await server.portfolio.quota(), { limit: 10, used: 44, plan: 'free', canAdd: false });
});

test('list: her photos with their id, and her quota', async () => {
  const { fetch } = fake([[200, { items: [PUBLISHED], quota: { limit: 150, used: 1, plan: 'studio', can_add: true } }]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  assert.deepEqual(await server.portfolio.list(), {
    items: [{ id: 'img1', url: 'https://media.example/a.jpg', description: 'Box braids', serviceIds: ['s1'] }],
    quota: { limit: 150, used: 1, plan: 'studio', canAdd: true },
  });
});

test('a file that is not an image, too big, or a bad id never reaches the network', async () => {
  const { fetch, calls } = fake([[200, {}]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  await assert.rejects(() => server.portfolio.upload(new Uint8Array([1]), { contentType: 'application/pdf' }), TypeError);
  await assert.rejects(() => server.portfolio.upload(new Uint8Array([1])), TypeError);
  await assert.rejects(() => server.portfolio.upload(new Uint8Array(0), { contentType: 'image/jpeg' }), TypeError);
  await assert.rejects(() => server.portfolio.upload(new Uint8Array(25 * 1024 * 1024 + 1), { contentType: 'image/jpeg' }), TypeError);
  await assert.rejects(() => server.portfolio.upload('a path', { contentType: 'image/jpeg' }), TypeError);
  for (const bad of ['', '../x', 'a/b', 'a.b', 'x'.repeat(65), 3]) {
    assert.throws(() => server.portfolio.remove(bad), TypeError);
  }
  assert.equal(calls.length, 0);
});

test('a Blob carries its own type', async () => {
  const { fetch, calls } = fake([[200, SLOT], [200, null], [200, PUBLISHED]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  await server.portfolio.upload(new Blob([new Uint8Array([1, 2])], { type: 'image/webp' }));
  assert.deepEqual(JSON.parse(calls[0].init.body), { ext: '.webp', content_type: 'image/webp' });
  assert.equal(calls[1].init.headers['Content-Type'], 'image/webp');
});

test('the storage refusing the bytes: nothing is published', async () => {
  const { fetch, calls } = fake([[200, SLOT], [403, null]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: API });
  await assert.rejects(() => server.portfolio.upload(new Uint8Array([1]), { contentType: 'image/jpeg' }),
    (e) => e instanceof BeautyGoError && e.code === 'upload_incomplete');
  assert.equal(calls.length, 2);
});

test('the site key never adds to the portfolio, and has no photo library', () => {
  const bg = createBeautyGo({ key: KEY, fetch: async () => ({}), baseUrl: API });
  assert.equal(bg.portfolio, undefined);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch: async () => ({}), baseUrl: API });
  assert.deepEqual(Object.keys(server.portfolio).sort(), ['list', 'quota', 'remove', 'upload']);
  for (const client of [bg, server]) {
    for (const word of ['library', 'phototheque', 'photoLibrary', 'inspirations']) {
      assert.equal(client[word], undefined);
    }
  }
  // A public key is not a secret key.
  assert.throws(() => createBeautyGoServer({ secretKey: KEY, fetch: async () => ({}) }), TypeError);
});
