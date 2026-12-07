// Image uploads: type checks (header and magic bytes), size cap, hash dedupe.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
export const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Detect the real image type from the first bytes. Returns the file extension or null. */
export function sniffImage(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('latin1', 0, 4) === 'GIF8') return 'gif';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (buf.toString('latin1', 4, 8) === 'ftyp') {
    const brand = buf.toString('latin1', 8, 12);
    if (brand === 'avif' || brand === 'avis') return 'avif';
  }
  return null;
}

/** Read a request body into a Buffer, failing with 413 as soon as it passes limit bytes. */
export function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > limit) {
      reject(new HttpError(413, `Too large: the limit is ${Math.round(limit / 1024 / 1024)} MB`));
      req.resume();
      return;
    }
    const chunks = [];
    let size = 0;
    let failed = false;
    req.on('data', (chunk) => {
      if (failed) return;
      size += chunk.length;
      if (size > limit) {
        failed = true;
        reject(new HttpError(413, `Too large: the limit is ${Math.round(limit / 1024 / 1024)} MB`));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => { if (!failed) resolve(Buffer.concat(chunks)); });
    req.on('error', (err) => { if (!failed) reject(err); });
  });
}

/**
 * Store an uploaded image. contentType is the request header; the bytes must
 * also look like an image. Returns { url, file, deduped }.
 */
export async function saveUpload(buf, contentType, uploadsDir) {
  const type = String(contentType ?? '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_TYPES.has(type)) throw new HttpError(415, 'Only jpeg, png, webp, avif or gif images are accepted');
  const ext = sniffImage(buf);
  if (!ext) throw new HttpError(415, 'The file is not a readable image');
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  const name = `${hash}.${ext}`;
  const file = path.join(uploadsDir, name);
  await fs.mkdir(uploadsDir, { recursive: true });
  let deduped = true;
  try {
    await fs.access(file);
  } catch {
    deduped = false;
    await fs.writeFile(file, buf);
  }
  return { url: `/uploads/${name}`, file, deduped };
}
