// BeautyGo site SDK, SERVER side, with her SECRET key: her profile data, and her PORTFOLIO
// (add and remove photos). Never her photo library: the SDK has no access to it.
// This file must never be imported by a page: it is its own entry (`@beautygo/site/server`)
// so that a browser bundle of `@beautygo/site` never carries it. Node 18+.

import { BeautyGoError } from './index.js';

const DEFAULT_BASE_URL = 'https://api-beautygo.technas.fr';
const SECRET_HEADER = 'X-BeautyGo-Secret';
/** A profile data key: 1 to 64 characters among a-z 0-9 _ . - */
const DATA_KEY = /^[a-z0-9_.-]{1,64}$/;

function dataKeyOf(value) {
  if (typeof value !== 'string' || !DATA_KEY.test(value)) {
    throw new TypeError('profile.data: a key is 1 to 64 characters among a-z 0-9 _ . -');
  }
  return value;
}

/** The images the portfolio takes, by content type, and the extension the API expects. */
const PORTFOLIO_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'image/gif': '.gif',
};
/** 25 MB: the largest photo the storage takes. */
const PORTFOLIO_MAX_BYTES = 25 * 1024 * 1024;
/** A portfolio media id: 1 to 64 characters among A-Z a-z 0-9 _ - */
const MEDIA_ID = /^[A-Za-z0-9_-]{1,64}$/;

function mediaIdOf(value) {
  if (typeof value !== 'string' || !MEDIA_ID.test(value)) {
    throw new TypeError('portfolio: a media id is 1 to 64 characters among A-Z a-z 0-9 _ -');
  }
  return value;
}

/** The bytes and their size, from a Buffer, a Uint8Array, an ArrayBuffer or a Blob/File. */
function bytesOf(file) {
  if (file instanceof ArrayBuffer) return { body: new Uint8Array(file), size: file.byteLength, type: null };
  if (ArrayBuffer.isView(file)) return { body: file, size: file.byteLength, type: null };
  if (typeof Blob !== 'undefined' && file instanceof Blob) return { body: file, size: file.size, type: file.type || null };
  throw new TypeError('portfolio.upload: `file` must be a Buffer, a Uint8Array, an ArrayBuffer or a Blob.');
}

/** A portfolio media as the API gives it: `{ id, url, description, serviceIds }`. */
function mediaOf(m) {
  return { id: m.id, url: m.url, description: m.description || null, serviceIds: m.service_ids || [] };
}

function quotaOf(q) {
  return q ? { limit: q.limit, used: q.used, plan: q.plan, canAdd: Boolean(q.can_add) } : null;
}

/** True in a web page (a browser tab, a web view): the secret key must never be there. */
function inABrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/**
 * A SERVER-SIDE client for one professional's profile data, with her SECRET key (`bgs_…`).
 *
 * She creates that key in her BeautyGo Pro account and gives it to her developer. It reads
 * everything, writes and removes. Keep it in an environment variable on your server:
 * NEVER in the code of a page, NEVER in a URL. This function refuses to run in a browser.
 *
 * Do not store secrets, passwords, tokens, payment data, identity documents, health data or
 * your clients' personal data here. Bank details and card numbers are refused by the API;
 * a value that looks like a token or a password is stored but comes back with a warning,
 * which this client prints with `console.warn`.
 */
export function createBeautyGoServer({ secretKey, baseUrl = DEFAULT_BASE_URL, fetch: fetchImpl, onWarning } = {}) {
  if (inABrowser()) {
    throw new Error('createBeautyGoServer: never use your secret key in a web page. Call BeautyGo from your server.');
  }
  if (typeof secretKey !== 'string' || !secretKey.startsWith('bgs_')) {
    throw new TypeError('createBeautyGoServer: `secretKey` must be the secret key (it starts with "bgs_").');
  }
  const doFetch = fetchImpl || globalThis.fetch;
  if (typeof doFetch !== 'function') {
    throw new TypeError('createBeautyGoServer: no `fetch` available. Pass one with the `fetch` option.');
  }
  const root = String(baseUrl).replace(/\/+$/, '');
  const warn = typeof onWarning === 'function'
    ? onWarning
    // The key and the kind of warning, never the value.
    : (w) => console.warn(`[BeautyGo] profile data "${w.cle}": ${w.sorte}. Do not store secrets here.`);

  async function call(method, path, { params, body } = {}) {
    const url = new URL(root + path);
    for (const [name, value] of Object.entries(params || {})) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(name, String(value));
    }
    const headers = { Accept: 'application/json', [SECRET_HEADER]: secretKey };
    const request = { method, headers, cache: 'no-store' };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      request.body = JSON.stringify(body);
    }
    let response;
    try {
      // A write is never repeated by the client: `ifVersion` is how you retry safely.
      response = await doFetch(url.toString(), request);
    } catch (cause) {
      const error = new BeautyGoError(0, 'network_error', 'BeautyGo could not be reached.');
      error.cause = cause;
      throw error;
    }
    let answer = null;
    try {
      answer = await response.json();
    } catch {
      answer = null;
    }
    if (!response.ok) {
      const code = (answer && answer.code) || (response.status === 429 ? 'rate_limited' : 'unexpected_response');
      const error = new BeautyGoError(response.status, code, answer && answer.message);
      // The portfolio limit: how many, out of how many, on which plan.
      if (code === 'quota_du_portfolio_atteint' && answer) {
        error.limit = answer.limit;
        error.used = answer.used;
        error.plan = answer.plan;
      }
      throw error;
    }
    return answer;
  }

  return {
    /**
     * Her PORTFOLIO (public photos). Add and remove only: her photo library is private and the
     * SDK never sees it. Read it in a page with the site key (`site.portfolio`).
     *
     * The number of photos depends on her plan (Free 10, Essentiel 30, Boost 60, Studio 150).
     * Above it, `upload` throws a `BeautyGoError` with code `quota_du_portfolio_atteint` and
     * `limit`, `used`, `plan`. After a downgrade everything stays online; she can still remove,
     * and adds again only once she is under her limit.
     */
    portfolio: {
      /** Her photos with their `id`, and her `quota`. */
      list() {
        return call('GET', '/v1/site/portfolio').then((body) => ({
          items: ((body && body.items) || []).map(mediaOf),
          quota: quotaOf(body && body.quota),
        }));
      },
      /** `{ limit, used, plan, canAdd }`. */
      quota() {
        return call('GET', '/v1/site/portfolio/quota').then(quotaOf);
      },
      /**
       * Add one photo: asks for an upload address, sends the bytes there, then publishes it.
       * `contentType` is required for bytes (a Blob carries its own). `serviceIds`: the services
       * the photo shows. Returns `{ id, url, description, serviceIds }`.
       */
      async upload(file, { contentType, description, serviceIds } = {}) {
        const { body, size, type } = bytesOf(file);
        const kind = String(contentType || type || '').toLowerCase();
        const ext = PORTFOLIO_TYPES[kind];
        if (!ext) {
          throw new TypeError(`portfolio.upload: \`contentType\` must be one of ${Object.keys(PORTFOLIO_TYPES).join(', ')}.`);
        }
        if (size <= 0 || size > PORTFOLIO_MAX_BYTES) {
          throw new TypeError('portfolio.upload: a photo is between 1 byte and 25 MB.');
        }
        const request = { ext, content_type: kind };
        if (description) request.description = String(description);
        if (serviceIds && serviceIds.length) request.service_ids = serviceIds.map(String);
        const slot = await call('POST', '/v1/site/portfolio/upload-url', { body: request });
        let sent;
        try {
          // Straight to the storage: the signed address is the authorization, not the secret key.
          sent = await doFetch(slot.upload_url, { method: 'PUT', headers: { 'Content-Type': kind }, body });
        } catch (cause) {
          const error = new BeautyGoError(0, 'network_error', 'The photo could not be sent to the storage.');
          error.cause = cause;
          throw error;
        }
        if (!sent.ok) {
          throw new BeautyGoError(sent.status, 'upload_incomplete', 'The storage refused the photo.');
        }
        const published = await call('POST', '/v1/site/portfolio/confirm', {
          body: { object_key: slot.object_key, file_size: size },
        });
        return mediaOf(published);
      },
      /** Remove one photo. Always allowed, even above her limit. Returns `true`. */
      remove(mediaId) {
        return call('DELETE', `/v1/site/portfolio/${mediaIdOf(mediaId)}`).then((body) => Boolean(body && body.removed));
      },
    },
    profile: {
      data: {
        /**
         * `read()` → `{ [key]: value }` (public and private) ; `read('key')` → the value, or
         * `undefined`. `{ space: 'public' | 'private' }` reads one space only.
         */
        read(dataKey, { space } = {}) {
          if (dataKey === undefined || dataKey === null) {
            return call('GET', '/v1/site/data', { params: { space } }).then((body) => (body && body.data) || {});
          }
          return call('GET', `/v1/site/data/${dataKeyOf(dataKey)}`).then(
            (body) => (body ? body.value : undefined),
            (error) => {
              if (error instanceof BeautyGoError && error.code === 'key_not_found') return undefined;
              throw error;
            },
          );
        },
        /** Every key with its space and version: `[{ key, value, space, version }]`. */
        list({ space } = {}) {
          return call('GET', '/v1/site/data', { params: { space } }).then((body) => (body && body.items) || []);
        },
        /**
         * Write one key. `space` is REQUIRED: `'public'` (her site may show it) or `'private'`.
         * `ifVersion` writes only if the key is still at that version (0 = must not exist yet) ;
         * `onlyIfAbsent` never replaces. Returns `{ key, value, space, version, warnings }`.
         */
        async write(dataKey, value, { space, ifVersion, onlyIfAbsent } = {}) {
          if (space !== 'public' && space !== 'private') {
            throw new TypeError('profile.data.write: `space` must be "public" or "private". Nothing is public by default.');
          }
          const body = { value, space };
          if (ifVersion !== undefined) body.if_version = ifVersion;
          if (onlyIfAbsent) body.only_if_absent = true;
          const answer = await call('PUT', `/v1/site/data/${dataKeyOf(dataKey)}`, { body });
          const warnings = (answer && answer.avertissements) || [];
          for (const w of warnings) warn(w);
          return { key: answer.key, value: answer.value, space: answer.space, version: answer.version, warnings };
        },
        /** Remove one key. Returns `true` when there was something to remove. */
        remove(dataKey, { ifVersion } = {}) {
          return call('DELETE', `/v1/site/data/${dataKeyOf(dataKey)}`, { params: { if_version: ifVersion } })
            .then((body) => Boolean(body && body.removed));
        },
      },
    },
  };
}
