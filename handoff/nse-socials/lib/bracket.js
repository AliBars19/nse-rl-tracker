// Read-only import of the NSE bracket kept by the Stream Overlays project.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export const DEFAULT_BRACKET_PATH = path.join(os.homedir(), 'Downloads', 'Stream Overlays', 'program', 'bracket.json');

/** Parsed bracket JSON, or null when the file does not exist. Throws on invalid JSON. */
export async function readBracket(file = DEFAULT_BRACKET_PATH) {
  let text;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
  return JSON.parse(text);
}
