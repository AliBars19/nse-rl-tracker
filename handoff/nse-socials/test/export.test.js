// Export smoke test: a real headless Chrome render of the f01 sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../lib/app.js';
import http from 'node:http';
import { createExporter, DEFAULT_CHROME } from '../lib/exporter.js';
import { pngSize } from '../lib/png.js';
import { decodePng } from './png-decode.js';

const hasChrome = fs.existsSync(DEFAULT_CHROME);

test('exports the f01 sample as a 2160x2880 PNG', { skip: !hasChrome && 'google-chrome not installed', timeout: 90000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nse-export-'));
  const app = createApp({ exportsDir: path.join(tmp, 'exports'), uploadsDir: path.join(tmp, 'uploads') });
  await app.listen(0);
  try {
    const res = await fetch(`${app.url()}/api/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'f01-headline', options: { accent: 'red', headlineFont: 'archivo' } }),
    });
    const body = await res.json();
    assert.equal(res.status, 200, JSON.stringify(body));
    assert.match(body.file, /^exports\/f01-headline-\d{8}-\d{6}\.png$/);
    const file = path.join(tmp, body.file);
    assert.deepEqual(pngSize(fs.readFileSync(file)), { width: 2160, height: 2880 });
    const served = await fetch(app.url() + body.url);
    assert.equal(served.status, 200);
    assert.equal(served.headers.get('content-type'), 'image/png');
    await served.arrayBuffer();
  } finally {
    await app.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// Regression (export race): the page turns green and reports ready only 1500 ms
// after load. A capture taken before ready would be red.
const SLOW_PAGE = `<!doctype html><html><body style="margin:0;background:rgb(220,0,0)">
<script>
addEventListener('load', () => setTimeout(() => {
  document.body.style.background = 'rgb(0,200,0)';
  requestAnimationFrame(() => requestAnimationFrame(() => { document.body.dataset.ready = '1'; }));
}, 1500));
</script></body></html>`;

test('export waits for the ready flag: a page that is ready after 1.5 s is captured in its final state', { skip: !hasChrome && 'google-chrome not installed', timeout: 90000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nse-slow-'));
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(SLOW_PAGE);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const ex = createExporter({ outDir: tmp });
    const out = await ex.exportPng({ template: 'f98-slow', url: `http://127.0.0.1:${server.address().port}/`, width: 200, height: 100 });
    const png = decodePng(fs.readFileSync(out.file));
    assert.deepEqual([png.width, png.height], [400, 200], 'device scale 2');
    for (const [x, y] of [[10, 10], [200, 100], [390, 190]]) {
      assert.deepEqual(png.pixel(x, y).slice(0, 3), [0, 200, 0], `pixel ${x},${y} shows the post-ready state`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
