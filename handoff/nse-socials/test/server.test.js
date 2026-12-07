import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../lib/app.js';
import { MAX_UPLOAD_BYTES } from '../lib/uploads.js';
import { safeJoin } from '../lib/paths.js';

// A real 1x1 PNG so the magic-byte check passes.
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

let app;
let base;
let tmp;

before(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'nse-socials-test-'));
  app = createApp({
    uploadsDir: path.join(tmp, 'uploads'),
    exportsDir: path.join(tmp, 'exports'),
    bracketPath: path.join(tmp, 'missing-bracket.json'),
    uploadLimit: 1024,
  });
  await app.listen(0);
  base = app.url();
});

after(async () => {
  await app.close();
  await fs.rm(tmp, { recursive: true, force: true });
});

const upload = (body, type) => fetch(`${base}/api/upload`, { method: 'POST', headers: { 'Content-Type': type }, body });

test('binds to 127.0.0.1 only', () => {
  assert.equal(app.server.address().address, '127.0.0.1');
});

test('upload accepts a png and stores it by hash', async () => {
  const res = await upload(PNG_1PX, 'image/png');
  assert.equal(res.status, 200);
  const { url } = await res.json();
  assert.match(url, /^\/uploads\/[0-9a-f]{16}\.png$/);
  const back = await fetch(base + url);
  assert.equal(back.status, 200);
  assert.equal(back.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await back.arrayBuffer()), PNG_1PX);
});

test('upload dedupes identical images', async () => {
  const a = await (await upload(PNG_1PX, 'image/png')).json();
  const b = await (await upload(PNG_1PX, 'image/png')).json();
  assert.equal(a.url, b.url);
  const files = await fs.readdir(path.join(tmp, 'uploads'));
  assert.equal(files.length, 1);
});

test('upload rejects non-image content types with 415', async () => {
  const res = await upload('hello', 'text/plain');
  assert.equal(res.status, 415);
});

test('upload rejects bytes that are not an image even with an image type (415)', async () => {
  const res = await upload('definitely not a png file', 'image/png');
  assert.equal(res.status, 415);
});

test('upload rejects oversize bodies with 413', async () => {
  const big = Buffer.concat([PNG_1PX, Buffer.alloc(2048)]);
  const res = await upload(big, 'image/png');
  assert.equal(res.status, 413);
});

test('default upload limit is 40 MB', () => {
  assert.equal(MAX_UPLOAD_BYTES, 40 * 1024 * 1024);
});

test('templates list is sorted ids that match the files', async () => {
  const ids = await (await fetch(`${base}/api/templates`)).json();
  assert.ok(Array.isArray(ids) && ids.length > 0);
  assert.deepEqual(ids, [...ids].sort());
  assert.ok(ids.includes('f01-headline'));
  for (const id of ids) assert.match(id, /^f\d{2}-[a-z0-9-]+$/);
});

test('export rejects invalid and unknown template ids without running Chrome', async () => {
  const post = (template) => fetch(`${base}/api/export`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ template, data: {} }) });
  assert.equal((await post('../server')).status, 400);
  assert.equal((await post('f01-headline/../../x')).status, 400);
  assert.equal((await post('')).status, 400);
  assert.equal((await post(42)).status, 400);
  assert.equal((await post('f99-does-not-exist')).status, 404);
  const bad = await fetch(`${base}/api/export`, { method: 'POST', body: 'not json' });
  assert.equal(bad.status, 400);
});

test('unknown job ids are 404', async () => {
  const res = await fetch(`${base}/api/jobs/00000000-0000-0000-0000-000000000000`);
  assert.equal(res.status, 404);
});

test('path traversal is blocked on every static mount', async () => {
  const probes = [
    '/uploads/..%2f..%2fserver.js',
    '/assets/..%2f..%2fpackage.json',
    '/fixtures/%2e%2e/%2e%2e/package.json',
    '/exports/..%2fpackage.json',
    '/..%2f..%2fetc/passwd',
    '/%2e%2e/package.json',
    '/templates/..%5c..%5cpackage.json',
  ];
  for (const probe of probes) {
    const res = await fetch(base + probe);
    const text = await res.text();
    assert.ok(res.status === 400 || res.status === 404, `${probe} gave ${res.status}`);
    assert.ok(!text.includes('nse-socials') && !text.includes('root:'), `${probe} leaked a file`);
  }
});

test('safeJoin keeps paths inside the base folder', () => {
  assert.equal(safeJoin('/srv/x', 'a/b.png'), path.resolve('/srv/x/a/b.png'));
  assert.equal(safeJoin('/srv/x', '../y'), null);
  assert.equal(safeJoin('/srv/x', '%2e%2e/y'), null);
  assert.equal(safeJoin('/srv/x', '%E0%A4%A'), null);
  assert.equal(safeJoin('/srv/x', 'a%00b'), null);
});

test('editor, render page, base css and templates are served', async () => {
  for (const [p, type] of [['/', 'text/html'], ['/render.html', 'text/html'], ['/styles/base.css', 'text/css'], ['/templates/f01-headline.js', 'text/javascript'], ['/assets/fonts/Archivo-var.ttf', 'font/ttf']]) {
    const res = await fetch(base + p);
    assert.equal(res.status, 200, p);
    assert.ok(res.headers.get('content-type').startsWith(type), p);
    await res.arrayBuffer();
  }
});

test('bracket endpoint is 404 when the file is missing', async () => {
  const res = await fetch(`${base}/api/bracket`);
  assert.equal(res.status, 404);
});

test('bracket endpoint returns the injected file read-only', async () => {
  const file = path.join(tmp, 'bracket.json');
  await fs.writeFile(file, JSON.stringify({ event: 'TEST', rounds: [] }));
  const other = createApp({ bracketPath: file, uploadsDir: path.join(tmp, 'u2'), exportsDir: path.join(tmp, 'e2') });
  await other.listen(0);
  try {
    const res = await fetch(`${other.url()}/api/bracket`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { event: 'TEST', rounds: [] });
    const post = await fetch(`${other.url()}/api/bracket`, { method: 'POST', body: '{}' });
    assert.equal(post.status, 404);
  } finally {
    await other.close();
  }
});

test('bracket endpoint reports invalid JSON as 500', async () => {
  const file = path.join(tmp, 'broken.json');
  await fs.writeFile(file, '{ nope');
  const other = createApp({ bracketPath: file, uploadsDir: path.join(tmp, 'u3'), exportsDir: path.join(tmp, 'e3') });
  await other.listen(0);
  try {
    const res = await fetch(`${other.url()}/api/bracket`);
    assert.equal(res.status, 500);
  } finally {
    await other.close();
  }
});
