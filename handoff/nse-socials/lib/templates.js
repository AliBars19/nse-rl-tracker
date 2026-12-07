// Template discovery: every public/templates/fNN-name.js file is a format.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const TEMPLATE_ID = /^f\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isTemplateId(id) {
  return typeof id === 'string' && TEMPLATE_ID.test(id);
}

/** Sorted template ids found in dir. */
export async function listTemplates(dir) {
  const names = await fs.readdir(dir).catch(() => []);
  return names
    .filter((n) => n.endsWith('.js') && isTemplateId(n.slice(0, -3)))
    .map((n) => n.slice(0, -3))
    .sort();
}

/**
 * Import a template module by id (fresh copy whenever the file changed, so
 * edits are picked up without restarting the server). Returns null when the id
 * is invalid or the file is missing.
 */
export async function loadTemplate(dir, id) {
  if (!isTemplateId(id)) return null;
  const file = path.join(dir, `${id}.js`);
  let stat;
  try {
    stat = await fs.stat(file);
  } catch {
    return null;
  }
  const mod = await import(`${pathToFileURL(file).href}?v=${stat.mtimeMs}`);
  return mod.default ?? null;
}
