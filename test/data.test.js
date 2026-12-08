import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as publicEntry from '../src/index.js';
import { BeautyGoError, createBeautyGo } from '../src/index.js';
import { createBeautyGoServer } from '../src/server.js';

const KEY = 'bgo_pk_' + 'k'.repeat(32);
const SECRET = 'bgs_' + 's'.repeat(43);

function fake(answers) {
  const calls = [];
  // One answer `[status, body]`, or several `[[status, body], ...]`: a single pair must not be
  // spread (its status would be read as an answer, and every call would fail as `network_error`).
  const queue = Array.isArray(answers[0]) ? [...answers] : [answers];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const [status, body] = queue.length > 1 ? queue.shift() : queue[0];
    return { ok: status >= 200 && status < 300, status, json: async () => body, headers: { get: () => null } };
  };
  return { fetch, calls };
}

test('the site key reads public profile data, and only reads', async () => {
  const { fetch, calls } = fake([200, { data: { travel_km: 20 }, items: [] }]);
  const bg = createBeautyGo({ key: KEY, fetch, baseUrl: 'https://api.example', retries: 0 });
  assert.deepEqual(await bg.profile.data.read(), { travel_km: 20 });
  assert.equal(calls[0].url, 'https://api.example/v1/site/data');
  assert.equal(calls[0].init.method, 'GET');
  assert.equal(calls[0].init.headers['X-BeautyGo-Key'], KEY);
  assert.equal(calls[0].init.headers['X-BeautyGo-Secret'], undefined);
  assert.deepEqual(Object.keys(bg.profile.data), ['read']);
});

test('one key: its value, or undefined when it is absent or private', async () => {
  const found = fake([200, { key: 'travel_km', value: 20, space: 'public', version: 3 }]);
  const bg = createBeautyGo({ key: KEY, fetch: found.fetch, baseUrl: 'https://api.example', retries: 0 });
  assert.equal(await bg.profile.data.read('travel_km'), 20);
  assert.equal(found.calls[0].url, 'https://api.example/v1/site/data/travel_km');
  const missing = fake([404, { code: 'key_not_found', message: 'No value under this key.' }]);
  const other = createBeautyGo({ key: KEY, fetch: missing.fetch, baseUrl: 'https://api.example', retries: 0 });
  assert.equal(await other.profile.data.read('alarm_code'), undefined);
  const closed = fake([403, { code: 'data_closed', message: 'closed' }]);
  const third = createBeautyGo({ key: KEY, fetch: closed.fetch, baseUrl: 'https://api.example', retries: 0 });
  await assert.rejects(() => third.profile.data.read('a'), (e) => e instanceof BeautyGoError && e.code === 'data_closed');
});

test('a key of the wrong shape never reaches the network', async () => {
  const { fetch, calls } = fake([200, {}]);
  const bg = createBeautyGo({ key: KEY, fetch, baseUrl: 'https://api.example' });
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example' });
  for (const bad of ['', 'Upper', 'a b', '../x', 'a/b', 'é', 'a'.repeat(65), 3, {}]) {
    assert.throws(() => bg.profile.data.read(bad), TypeError);
    assert.throws(() => server.profile.data.read(bad), TypeError);
    await assert.rejects(() => server.profile.data.write(bad, 1, { space: 'private' }), TypeError);
    assert.throws(() => server.profile.data.remove(bad), TypeError);
  }
  assert.equal(calls.length, 0);
});

test('the secret key travels in its header, never in the URL, never with the public key', async () => {
  const { fetch, calls } = fake([200, { data: { a: 1, b: 2 }, items: [{ key: 'a', value: 1, space: 'public', version: 1 }] }]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example/' });
  assert.deepEqual(await server.profile.data.read(), { a: 1, b: 2 });
  assert.deepEqual(await server.profile.data.read(null, { space: 'private' }), { a: 1, b: 2 });
  assert.equal((await server.profile.data.list({ space: 'public' })).length, 1);
  assert.equal(calls[0].url, 'https://api.example/v1/site/data');
  assert.equal(calls[1].url, 'https://api.example/v1/site/data?space=private');
  assert.equal(calls[2].url, 'https://api.example/v1/site/data?space=public');
  for (const call of calls) {
    assert.equal(call.init.headers['X-BeautyGo-Secret'], SECRET);
    assert.equal(call.init.headers['X-BeautyGo-Key'], undefined);
    assert.ok(!call.url.includes(SECRET) && !call.url.includes('bgs_'));
    assert.equal(call.init.cache, 'no-store');
  }
});

test('the server client refuses a wrong key and refuses to run in a web page', () => {
  assert.throws(() => createBeautyGoServer({ secretKey: KEY }), TypeError);
  assert.throws(() => createBeautyGoServer({}), TypeError);
  globalThis.window = {};
  globalThis.document = {};
  try {
    assert.throws(() => createBeautyGoServer({ secretKey: SECRET, fetch: async () => ({}) }), /never use your secret key in a web page/);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
  assert.ok(createBeautyGoServer({ secretKey: SECRET, fetch: async () => ({}) }));
});

test('write: the space is required, nothing is public by default', async () => {
  const { fetch, calls } = fake([200, { key: 'brands', value: ['Mizani'], space: 'public', version: 1, avertissements: [] }]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example' });
  await assert.rejects(() => server.profile.data.write('brands', ['Mizani']), TypeError);
  await assert.rejects(() => server.profile.data.write('brands', ['Mizani'], { space: 'everyone' }), TypeError);
  assert.equal(calls.length, 0);
  const written = await server.profile.data.write('brands', ['Mizani'], { space: 'public', ifVersion: 0, onlyIfAbsent: true });
  assert.deepEqual(written, { key: 'brands', value: ['Mizani'], space: 'public', version: 1, warnings: [] });
  assert.equal(calls[0].init.method, 'PUT');
  assert.equal(calls[0].url, 'https://api.example/v1/site/data/brands');
  assert.deepEqual(JSON.parse(calls[0].init.body), { value: ['Mizani'], space: 'public', if_version: 0, only_if_absent: true });
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
});

test('a warning is printed with the key and its kind, never the value', async () => {
  const token = 'sk_live_51Habcdefghijklmnop';
  const { fetch } = fake([200, {
    key: 'till_access', value: token, space: 'private', version: 1,
    avertissements: [{ cle: 'till_access', sorte: 'ressemble_a_un_jeton' }],
  }]);
  const printed = [];
  const original = console.warn;
  console.warn = (...args) => printed.push(args.join(' '));
  try {
    const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example' });
    const written = await server.profile.data.write('till_access', token, { space: 'private' });
    assert.deepEqual(written.warnings, [{ cle: 'till_access', sorte: 'ressemble_a_un_jeton' }]);
  } finally {
    console.warn = original;
  }
  assert.equal(printed.length, 1);
  assert.ok(printed[0].includes('till_access') && printed[0].includes('ressemble_a_un_jeton'));
  assert.ok(!printed[0].includes(token) && !printed[0].includes(SECRET));
  const seen = [];
  const quiet = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example', onWarning: (w) => seen.push(w) });
  await quiet.profile.data.write('till_access', token, { space: 'private' });
  assert.deepEqual(seen, [{ cle: 'till_access', sorte: 'ressemble_a_un_jeton' }]);
});

test('a refusal is an error with a stable code, and a write is never repeated', async () => {
  for (const [status, code] of [[422, 'coordonnees_bancaires_refusees'], [403, 'limite_de_cles'], [412, 'version_changee'],
    [413, 'valeur_trop_longue'], [401, 'unknown_secret_key'], [403, 'secret_key_in_browser'], [429, 'too_many_requests']]) {
    const { fetch, calls } = fake([status, { code, message: 'why' }]);
    const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example' });
    await assert.rejects(() => server.profile.data.write('a', 1, { space: 'private' }),
      (e) => e instanceof BeautyGoError && e.code === code && e.status === status);
    assert.equal(calls.length, 1, code);
  }
});

test('remove: true when something was removed, with ifVersion in the query', async () => {
  const { fetch, calls } = fake([[200, { removed: true }], [200, { removed: false }]]);
  const server = createBeautyGoServer({ secretKey: SECRET, fetch, baseUrl: 'https://api.example' });
  assert.equal(await server.profile.data.remove('note', { ifVersion: 2 }), true);
  assert.equal(await server.profile.data.remove('note'), false);
  assert.equal(calls[0].init.method, 'DELETE');
  assert.equal(calls[0].url, 'https://api.example/v1/site/data/note?if_version=2');
  assert.equal(calls[1].url, 'https://api.example/v1/site/data/note');
});

test('the network down is a BeautyGoError, not a crash', async () => {
  const server = createBeautyGoServer({ secretKey: SECRET, baseUrl: 'https://api.example', fetch: async () => { throw new Error('down'); } });
  await assert.rejects(() => server.profile.data.read(), (e) => e instanceof BeautyGoError && e.code === 'network_error');
});

test('the page entry never carries the secret-key client', async () => {
  const { readFile } = await import('node:fs/promises');
  assert.equal(publicEntry.createBeautyGoServer, undefined);
  const page = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.ok(!page.includes('X-BeautyGo-Secret') && !page.includes('bgs_') && !page.includes('secretKey'));
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.exports['./server'].default, './src/server.js');
});
