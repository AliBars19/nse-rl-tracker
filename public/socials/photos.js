// Photos stay in the browser. A file you add is kept as a Blob in IndexedDB (keyed by
// a hash of its content, so the same photo is stored once) and shown through an object
// URL. Nothing is uploaded. Saved posts refer to a photo as "idb:<key>"; toStored and
// fromStored convert between that and the object URLs the editor works with.

const DB_NAME = 'nse-socials';
const STORE = 'photos';
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const MAX_BYTES = 40 * 1024 * 1024;

const urlToKey = new Map(); // object URL -> key
const keyToUrl = new Map(); // key -> object URL (one per page load)
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in globalThis)) return reject(new Error('IndexedDB is not available'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Could not open the photo store'));
    });
    dbPromise.catch(() => { dbPromise = null; });
  }
  return dbPromise;
}

async function dbRun(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = () => reject(tx.error ?? new Error('Photo store error'));
    tx.onabort = () => reject(tx.error ?? new Error('Photo store aborted'));
  });
}

async function hashOf(blob) {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function urlFor(key, blob) {
  let url = keyToUrl.get(key);
  if (!url) {
    url = URL.createObjectURL(blob);
    keyToUrl.set(key, url);
    urlToKey.set(url, key);
  }
  return url;
}

/**
 * Add an image file. Resolves { url, saved }: url is the object URL to put in the post,
 * saved is false when the browser would not store it (the photo then lasts until reload).
 */
export async function addPhoto(file) {
  if (!ALLOWED.includes(file.type)) throw new Error('Use a JPEG, PNG, WebP, AVIF or GIF image');
  if (file.size > MAX_BYTES) throw new Error('That image is over 40 MB');
  const key = await hashOf(file);
  const url = urlFor(key, file);
  let saved = true;
  try {
    await dbRun('readwrite', (store) => store.put(file, key));
  } catch (err) {
    console.warn('Photo not saved for later', err);
    saved = false;
  }
  return { url, saved };
}

/** Copy of data with every photo object URL replaced by "idb:<key>" (JSON safe). */
export function toStored(data) {
  return JSON.parse(JSON.stringify(data ?? null, (_k, v) => (typeof v === 'string' && urlToKey.has(v) ? `idb:${urlToKey.get(v)}` : v)));
}

function collectKeys(node, keys) {
  if (typeof node === 'string') {
    if (node.startsWith('idb:')) keys.add(node.slice(4));
  } else if (Array.isArray(node)) {
    for (const n of node) collectKeys(n, keys);
  } else if (node && typeof node === 'object') {
    for (const n of Object.values(node)) collectKeys(n, keys);
  }
}

/**
 * Copy of saved data with "idb:<key>" turned back into object URLs. A photo that is no
 * longer in the store (browser data was cleared) becomes null, so the field is empty
 * instead of pointing at nothing.
 */
export async function fromStored(data) {
  const keys = new Set();
  collectKeys(data, keys);
  if (!keys.size) return data;
  const found = new Map();
  await Promise.all([...keys].map(async (key) => {
    if (keyToUrl.has(key)) return found.set(key, keyToUrl.get(key));
    try {
      const blob = await dbRun('readonly', (store) => store.get(key));
      if (blob) found.set(key, urlFor(key, blob));
    } catch (err) {
      console.warn('Could not read a saved photo', err);
    }
  }));
  const walk = (node) => {
    if (typeof node === 'string') return node.startsWith('idb:') ? (found.get(node.slice(4)) ?? '') : node;
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const out = Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v)]));
      return out.url === '' ? null : out; // an image whose file is gone
    }
    return node;
  };
  return walk(data);
}
