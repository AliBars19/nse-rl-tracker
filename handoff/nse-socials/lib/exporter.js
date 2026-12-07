// PNG export through headless Google Chrome, one job at a time.
// Chrome is driven over the DevTools protocol (lib/cdp.js): open the render page,
// wait until it sets body[data-ready="1"] (fonts, images and fitText done), and
// only then capture, so a PNG can never show text before it was fitted.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { launchChrome } from './cdp.js';

export const DEFAULT_CHROME = '/usr/bin/google-chrome';
const POLL_MS = 100;
const CLOSE_GRACE_MS = 5000;

/** YYYYMMDD-HHMMSS in local time. */
export function stamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`;
}

/** Chrome arguments: headless, DevTools on the fd 3/4 pipe, throwaway profile. Never --no-sandbox. */
export function chromeArgs({ profileDir }) {
  return [
    '--headless=new',
    '--remote-debugging-pipe',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${profileDir}`,
    'about:blank',
  ];
}

const READY_CHECK = `(() => {
  const b = document.body;
  if (!b) return '';
  if (b.dataset.error) return 'error:' + b.dataset.error;
  return b.dataset.ready === '1' ? 'ready' : '';
})()`;

async function waitReady(cdp, send, deadline) {
  for (;;) {
    let state = '';
    try {
      state = (await send('Runtime.evaluate', { expression: READY_CHECK, returnByValue: true })).result?.value ?? '';
    } catch (err) {
      if (cdp.closed) throw err;
      // The page context can be swapped mid-navigation; try again.
    }
    if (state === 'ready') return;
    if (state.startsWith('error:')) throw new Error(`The render page failed: ${state.slice(6)}`);
    if (Date.now() >= deadline) throw new Error('The render page did not finish (fonts, images or text fitting) in time');
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

/** Open url at width x height (device scale 2), wait for ready, return the PNG bytes. */
async function capture(cdp, { url, width, height }, deadline) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => cdp.send(method, params, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  const nav = await send('Page.navigate', { url });
  if (nav.errorText) throw new Error(`Could not open the render page: ${nav.errorText}`);
  await waitReady(cdp, send, deadline);
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  return Buffer.from(shot.data, 'base64');
}

async function closeChrome(chrome) {
  const timer = setTimeout(chrome.kill, CLOSE_GRACE_MS);
  if (!chrome.cdp.closed) chrome.cdp.send('Browser.close').catch(() => {});
  await chrome.exited;
  clearTimeout(timer);
}

async function freeName(dir, base) {
  for (let i = 1; ; i += 1) {
    const name = i === 1 ? `${base}.png` : `${base}-${i}.png`;
    try {
      await fs.access(path.join(dir, name));
    } catch {
      return name;
    }
  }
}

/** Why Chrome went away, for the error message. */
async function exitReason(chrome, err) {
  const ended = await Promise.race([chrome.exited, new Promise((r) => setTimeout(() => r(null), 1000))]);
  if (ended?.error) return new Error(`Could not start Chrome: ${ended.error.message}`);
  if (ended && ended.code !== 0) return new Error(`Chrome exited with code ${ended.code ?? ended.signal}: ${chrome.log().slice(-600)}`);
  return err;
}

/**
 * createExporter returns { exportPng(job) } where job is
 * { template, url, width, height }. Jobs run one after another. The export
 * fails (and writes nothing) if the page does not report ready within timeoutMs.
 */
export function createExporter({ chromePath = DEFAULT_CHROME, outDir, timeoutMs = 60000 } = {}) {
  let chain = Promise.resolve();

  async function doExport(job) {
    await fs.mkdir(outDir, { recursive: true });
    const profileDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nse-socials-chrome-'));
    const chrome = launchChrome(chromePath, chromeArgs({ profileDir }));
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        chrome.kill();
        reject(new Error(`Chrome took longer than ${timeoutMs / 1000} s`));
      }, timeoutMs);
    });
    try {
      let png;
      try {
        png = await Promise.race([capture(chrome.cdp, job, Date.now() + timeoutMs - 500), timeout]);
      } catch (err) {
        throw chrome.cdp.closed ? await exitReason(chrome, err) : err;
      }
      const name = await freeName(outDir, `${job.template}-${stamp()}`);
      const file = path.join(outDir, name);
      await fs.writeFile(file, png, { flag: 'wx' });
      return { file, name };
    } finally {
      clearTimeout(timer);
      await closeChrome(chrome);
      await fs.rm(profileDir, { recursive: true, force: true });
    }
  }

  return {
    exportPng(job) {
      const result = chain.then(() => doExport(job));
      chain = result.catch(() => {});
      return result;
    },
  };
}
