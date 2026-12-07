// HTTP app: static files, uploads, template list, export jobs, bracket import.
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readBracket, DEFAULT_BRACKET_PATH } from './bracket.js';
import { createExporter, DEFAULT_CHROME } from './exporter.js';
import { serveFile } from './static.js';
import { listTemplates, loadTemplate, isTemplateId } from './templates.js';
import { HttpError, MAX_UPLOAD_BYTES, readBody, saveUpload } from './uploads.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_JSON_BYTES = 5 * 1024 * 1024;

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(text);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

/**
 * Build the app. Every path is injectable so tests can use temp folders and a
 * fake bracket file. Returns { server, listen(port, host), url() }.
 */
export function createApp(opts = {}) {
  const root = opts.root ?? ROOT;
  const dirs = {
    public: opts.publicDir ?? path.join(root, 'public'),
    assets: opts.assetsDir ?? path.join(root, 'assets'),
    fixtures: opts.fixturesDir ?? path.join(root, 'fixtures'),
    uploads: opts.uploadsDir ?? path.join(root, 'uploads'),
    exports: opts.exportsDir ?? path.join(root, 'exports'),
  };
  const templatesDir = opts.templatesDir ?? path.join(dirs.public, 'templates');
  const bracketPath = opts.bracketPath ?? DEFAULT_BRACKET_PATH;
  const uploadLimit = opts.uploadLimit ?? MAX_UPLOAD_BYTES;
  const exporter = createExporter({
    chromePath: opts.chromePath ?? DEFAULT_CHROME,
    outDir: dirs.exports,
    timeoutMs: opts.exportTimeoutMs ?? 60000,
  });
  const jobs = new Map();

  async function handleExport(req, res, baseUrl) {
    const body = await readBody(req, MAX_JSON_BYTES);
    let payload;
    try {
      payload = JSON.parse(body.toString('utf8'));
    } catch {
      throw new HttpError(400, 'Body must be JSON');
    }
    const { template, data = null, options = {} } = payload ?? {};
    if (!isTemplateId(template)) throw new HttpError(400, 'Invalid template id');
    const tpl = await loadTemplate(templatesDir, template);
    if (!tpl) throw new HttpError(404, `Unknown template ${template}`);
    const [width, height] = tpl.size;
    const id = crypto.randomUUID();
    jobs.set(id, { template, data, options });
    try {
      const out = await exporter.exportPng({
        template, width, height,
        url: `${baseUrl}/render.html?job=${id}`,
      });
      sendJson(res, 200, { file: `exports/${out.name}`, url: `/exports/${encodeURIComponent(out.name)}`, width: width * 2, height: height * 2 });
    } finally {
      jobs.delete(id);
    }
  }

  async function route(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    if (p === '/api/templates' && req.method === 'GET') return sendJson(res, 200, await listTemplates(templatesDir));
    if (p === '/api/upload') {
      if (req.method !== 'POST') return sendError(res, 405, 'POST an image');
      const buf = await readBody(req, uploadLimit);
      const saved = await saveUpload(buf, req.headers['content-type'], dirs.uploads);
      return sendJson(res, 200, { url: saved.url });
    }
    if (p === '/api/export') {
      if (req.method !== 'POST') return sendError(res, 405, 'POST a job');
      return handleExport(req, res, baseUrl);
    }
    const jobMatch = p.match(/^\/api\/jobs\/([0-9a-f-]{36})$/);
    if (jobMatch && req.method === 'GET') {
      const job = jobs.get(jobMatch[1]);
      if (!job) return sendError(res, 404, 'No such job');
      return sendJson(res, 200, job);
    }
    if (p === '/api/bracket' && req.method === 'GET') {
      let bracket;
      try {
        bracket = await readBracket(bracketPath);
      } catch (err) {
        return sendError(res, 500, `bracket.json could not be read: ${err.message}`);
      }
      if (!bracket) return sendError(res, 404, 'No NSE bracket file found');
      return sendJson(res, 200, bracket);
    }
    if (p.startsWith('/api/')) return sendError(res, 404, 'Unknown API route');

    if (req.method !== 'GET' && req.method !== 'HEAD') return sendError(res, 405, 'Method not allowed');
    const mounts = [['/assets/', dirs.assets], ['/uploads/', dirs.uploads], ['/fixtures/', dirs.fixtures], ['/exports/', dirs.exports]];
    for (const [prefix, dir] of mounts) {
      if (p.startsWith(prefix)) {
        if (await serveFile(res, dir, p.slice(prefix.length))) return;
        return sendError(res, 404, 'Not found');
      }
    }
    const rel = p === '/' ? 'index.html' : p.slice(1);
    if (await serveFile(res, dirs.public, rel)) return;
    return sendError(res, 404, 'Not found');
  }

  const server = http.createServer((req, res) => {
    route(req, res).catch((err) => {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(`[nse-socials] ${req.method} ${req.url}:`, err);
      if (!res.headersSent) sendError(res, status, err.message || 'Server error');
      else res.end();
    });
  });

  return {
    server,
    dirs,
    listen(port = 4317, host = '127.0.0.1') {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => resolve(server.address()));
      });
    },
    url() {
      return `http://127.0.0.1:${server.address().port}`;
    },
    close() {
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
