// Resolve a request path inside a base folder, refusing anything that escapes it.
import path from 'node:path';

/**
 * Turn a URL path (already stripped of its mount prefix) into an absolute file
 * path inside baseDir. Returns null for traversal attempts, bad encodings and
 * NUL bytes, so callers can answer 400/404 without touching the disk.
 */
export function safeJoin(baseDir, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  const base = path.resolve(baseDir);
  const full = path.resolve(base, '.' + path.posix.normalize('/' + decoded));
  if (full !== base && !full.startsWith(base + path.sep)) return null;
  const rel = decoded.split('/');
  if (rel.includes('..')) return null;
  return full;
}
