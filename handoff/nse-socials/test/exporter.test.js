import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromeArgs, createExporter, stamp } from '../lib/exporter.js';
import { pngSize } from '../lib/png.js';

// Two PNGs: what the fake page shows before (2x2) and after (1x1) it reports ready.
const PNG_READY = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const PNG_EARLY = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEUlEQVR42mP8z8DwnwEIGGEMAD0iA/3ZXv0rAAAAAElFTkSuQmCC';

/**
 * A fake "chrome" that speaks the DevTools pipe protocol on fd 3/4. Its source is
 * this function, written out as a script with the config baked in.
 * mode: 'ready' (ready after readyAfter polls), 'never', 'error' (page error),
 * 'crash' (exits 3 on the first command), 'navfail'.
 */
function fakeMain(fs, net, cfg) {
  // Sockets, not fs streams: a pending fs read on the pipe would block process.exit.
  const out = new net.Socket({ fd: 4, writable: true });
  const input = new net.Socket({ fd: 3, readable: true });
  fs.writeFileSync(cfg.argsFile, JSON.stringify(process.argv.slice(2)));
  let polls = 0;
  let buf = '';
  const reply = (id, result) => out.write(JSON.stringify({ id, result }) + '\0');
  input.on('data', (chunk) => {
    buf += chunk;
    for (let i = buf.indexOf('\0'); i !== -1; i = buf.indexOf('\0')) {
      const msg = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      if (cfg.mode === 'crash') process.exit(3);
      const ready = cfg.mode === 'ready' && polls >= cfg.readyAfter;
      if (msg.method === 'Target.createTarget') reply(msg.id, { targetId: 't1' });
      else if (msg.method === 'Target.attachToTarget') reply(msg.id, { sessionId: 's1' });
      else if (msg.method === 'Page.navigate') reply(msg.id, cfg.mode === 'navfail' ? { errorText: 'net::ERR_CONNECTION_REFUSED' } : { frameId: 'f' });
      else if (msg.method === 'Runtime.evaluate') {
        polls += 1;
        reply(msg.id, { result: { type: 'string', value: cfg.mode === 'error' ? 'error:Bad template id' : ready ? 'ready' : '' } });
      } else if (msg.method === 'Page.captureScreenshot') reply(msg.id, { data: ready ? cfg.pngReady : cfg.pngEarly });
      else if (msg.method === 'Browser.close') {
        reply(msg.id, {});
        setTimeout(() => process.exit(0), 10);
      } else reply(msg.id, {});
    }
  });
}

async function fakeChrome(dir, { mode = 'ready', readyAfter = 3 } = {}) {
  const file = path.join(dir, `fake-chrome-${mode}.mjs`);
  const cfg = { mode, readyAfter, argsFile: path.join(dir, 'args.json'), pngReady: PNG_READY, pngEarly: PNG_EARLY };
  await fs.writeFile(file, `#!${process.execPath}\nimport fs from 'node:fs';\nimport net from 'node:net';\n(${fakeMain.toString()})(fs, net, ${JSON.stringify(cfg)});\n`, { mode: 0o755 });
  return file;
}

async function withDir(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nse-exp-'));
  try {
    return await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

const job = { template: 'f01-headline', url: 'http://127.0.0.1:1/render.html?job=1', width: 1080, height: 1440 };

test('stamp formats local time as YYYYMMDD-HHMMSS', () => {
  assert.equal(stamp(new Date(2026, 11, 7, 9, 5, 3)), '20261207-090503');
});

test('chromeArgs: headless, DevTools pipe, throwaway profile, never --no-sandbox', () => {
  const args = chromeArgs({ profileDir: '/p' });
  for (const a of ['--headless=new', '--remote-debugging-pipe', '--hide-scrollbars', '--user-data-dir=/p']) assert.ok(args.includes(a), a);
  assert.ok(!args.includes('--no-sandbox'));
  assert.ok(!args.some((a) => a.startsWith('--screenshot')), 'the PNG comes from the protocol, not --screenshot');
});

test('exporter captures only after the page reports ready, with unique names', async () => {
  await withDir(async (dir) => {
    const ex = createExporter({ chromePath: await fakeChrome(dir, { readyAfter: 4 }), outDir: path.join(dir, 'out') });
    const [a, b] = await Promise.all([ex.exportPng(job), ex.exportPng(job)]);
    assert.notEqual(a.name, b.name);
    assert.match(a.name, /^f01-headline-\d{8}-\d{6}(-\d+)?\.png$/);
    assert.deepEqual(pngSize(await fs.readFile(a.file)), { width: 1, height: 1 }, 'the post-ready capture');
    assert.deepEqual(pngSize(await fs.readFile(b.file)), { width: 1, height: 1 });
    const args = JSON.parse(await fs.readFile(path.join(dir, 'args.json'), 'utf8'));
    const profile = args.find((a) => a.startsWith('--user-data-dir=')).slice('--user-data-dir='.length);
    await assert.rejects(fs.access(profile), 'the throwaway profile is deleted');
  });
});

test('exporter fails and writes nothing when the page never reports ready', async () => {
  await withDir(async (dir) => {
    const ex = createExporter({ chromePath: await fakeChrome(dir, { mode: 'never' }), outDir: path.join(dir, 'out'), timeoutMs: 1500 });
    await assert.rejects(ex.exportPng(job), /did not finish|longer than/);
    assert.deepEqual(await fs.readdir(path.join(dir, 'out')), []);
  });
});

test('exporter reports a render page error or a failed navigation', async () => {
  await withDir(async (dir) => {
    const ex = createExporter({ chromePath: await fakeChrome(dir, { mode: 'error' }), outDir: path.join(dir, 'out') });
    await assert.rejects(ex.exportPng(job), /render page failed: Bad template id/);
    const nav = createExporter({ chromePath: await fakeChrome(dir, { mode: 'navfail' }), outDir: path.join(dir, 'out') });
    await assert.rejects(nav.exportPng(job), /ERR_CONNECTION_REFUSED/);
  });
});

test('exporter reports a Chrome crash or a missing Chrome and keeps working afterwards', async () => {
  await withDir(async (dir) => {
    const bad = createExporter({ chromePath: await fakeChrome(dir, { mode: 'crash' }), outDir: path.join(dir, 'out') });
    await assert.rejects(bad.exportPng(job), /code 3/);
    await assert.rejects(bad.exportPng(job), /code 3/);
    const missing = createExporter({ chromePath: path.join(dir, 'no-chrome'), outDir: path.join(dir, 'out') });
    await assert.rejects(missing.exportPng(job), /Could not start Chrome/);
  });
});

test('pngSize reads IHDR and rejects non-PNG data', () => {
  assert.equal(pngSize(Buffer.from('hello world, not a png at all')), null);
});
