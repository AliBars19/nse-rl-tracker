// Contract checks for EVERY file in public/templates, so new templates are covered automatically.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildCtx, normalizeData, renderPost } from '../public/core/render.js';
import { cssViolations, DASHES } from './house-rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public', 'templates');
const FILES = fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).sort();

const TYPES = new Set(['image', 'richtext', 'text', 'textarea', 'number', 'select', 'toggle', 'list']);
const GROUPS = new Set(['Match', 'Club', 'Player', 'League', 'Reel']);
const SIZES = ['1080x1440', '1080x1920'];
const TEXT_TYPES = new Set(['richtext', 'text', 'textarea']);

/** Every string anywhere inside a value (for the dash check). */
function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function checkFields(fields, where) {
  assert.ok(Array.isArray(fields) && fields.length > 0, `${where}: fields must be a non-empty array`);
  const keys = new Set();
  for (const f of fields) {
    const at = `${where}.${f.key}`;
    assert.match(f.key ?? '', /^[a-zA-Z][a-zA-Z0-9]*$/, `${at}: key must be a simple identifier`);
    assert.ok(!keys.has(f.key), `${at}: duplicate key`);
    keys.add(f.key);
    assert.ok(TYPES.has(f.type), `${at}: unknown type ${f.type}`);
    assert.ok(typeof f.label === 'string' && f.label.length > 0, `${at}: needs a label`);
    if (f.type === 'select') {
      assert.ok(Array.isArray(f.options) && f.options.length > 0, `${at}: select needs options`);
      for (const o of f.options) assert.ok(o.value !== undefined && typeof o.label === 'string', `${at}: option needs value and label`);
      if (f.default !== undefined) assert.ok(f.options.some((o) => o.value === f.default), `${at}: default not in options`);
    }
    if (f.type === 'number') {
      if (f.min !== undefined && f.max !== undefined) assert.ok(f.min <= f.max, `${at}: min > max`);
      if (f.default !== undefined) {
        assert.equal(typeof f.default, 'number', `${at}: default must be a number`);
        if (f.min !== undefined) assert.ok(f.default >= f.min, `${at}: default below min`);
        if (f.max !== undefined) assert.ok(f.default <= f.max, `${at}: default above max`);
      }
    }
    if (f.type === 'toggle' && f.default !== undefined) assert.equal(typeof f.default, 'boolean', `${at}: toggle default must be boolean`);
    if (TEXT_TYPES.has(f.type) && f.default !== undefined) assert.equal(typeof f.default, 'string', `${at}: default must be a string`);
    if (f.type === 'list') {
      checkFields(f.item, `${at}[]`);
      if (f.min !== undefined && f.max !== undefined) assert.ok(f.min <= f.max, `${at}: min > max`);
      if (f.default !== undefined) {
        assert.ok(Array.isArray(f.default), `${at}: list default must be an array`);
        if (f.max !== undefined) assert.ok(f.default.length <= f.max, `${at}: default longer than max`);
        if (f.min !== undefined) assert.ok(f.default.length >= f.min, `${at}: default shorter than min`);
      }
    }
  }
}

/** Image urls used in data, so we can check sample fixtures exist. */
function imageUrls(fields, data, out = []) {
  for (const f of fields) {
    const v = data?.[f.key];
    if (f.type === 'image' && v) out.push(typeof v === 'string' ? v : v.url);
    if (f.type === 'list' && Array.isArray(v)) v.forEach((item) => imageUrls(f.item, item, out));
  }
  return out;
}

/** Copy of data with every text field (also inside lists) set to a probe string. */
function withProbe(fields, data, probe) {
  const out = { ...data };
  for (const f of fields) {
    if (TEXT_TYPES.has(f.type)) out[f.key] = probe;
    if (f.type === 'list') out[f.key] = (data[f.key] ?? []).map((item) => withProbe(f.item, item, probe));
  }
  return out;
}

test('there is at least one template', () => {
  assert.ok(FILES.length > 0);
});

for (const file of FILES) {
  const id = file.slice(0, -3);
  const load = async () => (await import(pathToFileURL(path.join(DIR, file)).href)).default;

  test(`${id}: loads and matches its file name`, async () => {
    assert.match(id, /^f\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/, 'file name must be fNN-name.js');
    const tpl = await load();
    assert.ok(tpl, 'needs a default export');
    assert.equal(tpl.id, id);
    assert.ok(typeof tpl.name === 'string' && tpl.name.length > 0, 'needs a name');
    assert.ok(GROUPS.has(tpl.group), `group must be one of ${[...GROUPS].join(', ')}`);
    assert.ok(SIZES.includes(`${tpl.size?.[0]}x${tpl.size?.[1]}`), `size must be one of ${SIZES.join(', ')}`);
    assert.equal(typeof tpl.render, 'function');
    assert.equal(typeof tpl.css, 'string');
    assert.ok(tpl.sample && typeof tpl.sample === 'object', 'needs a sample');
    if (tpl.fromBracket !== undefined) assert.equal(typeof tpl.fromBracket, 'function');
  });

  test(`${id}: fields are valid`, async () => {
    const tpl = await load();
    checkFields(tpl.fields, id);
    const known = new Set(tpl.fields.map((f) => f.key));
    for (const key of Object.keys(tpl.sample)) assert.ok(known.has(key), `sample key ${key} is not a field`);
  });

  test(`${id}: sample images exist on disk`, async () => {
    const tpl = await load();
    for (const url of imageUrls(tpl.fields, tpl.sample)) {
      assert.match(url, /^\/(fixtures|assets)\//, `${url}: samples must use /fixtures or /assets`);
      assert.ok(fs.existsSync(path.join(ROOT, url)), `${url} is missing`);
    }
  });

  test(`${id}: render(sample) returns HTML, also through renderPost`, async () => {
    const tpl = await load();
    const html = tpl.render(normalizeData(tpl, tpl.sample), buildCtx({}, tpl));
    assert.equal(typeof html, 'string');
    assert.ok(html.trim().length > 0);
    for (const options of [{}, { accent: 'amber', headlineFont: 'chakra' }, { accent: 'white' }]) {
      assert.ok(renderPost(tpl, tpl.sample, options).length > html.length);
    }
    // Empty data must not crash (every field falls back to its default).
    assert.ok(renderPost(tpl, {}).length > 0);
  });

  test(`${id}: user text is escaped`, async () => {
    const tpl = await load();
    const probe = '<img src=x onerror=alert(1)>';
    const html = renderPost(tpl, withProbe(tpl.fields, normalizeData(tpl, tpl.sample), probe));
    assert.ok(!html.includes(probe), 'a text field reached the HTML unescaped');
  });

  test(`${id}: css selectors are scoped under .t-${id.split('-')[0]}`, async () => {
    const tpl = await load();
    const scope = `.t-${id.split('-')[0]}`;
    const css = tpl.css.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /@keyframes|@import|@font-face/, 'no keyframes, imports or font faces in template css');
    for (const m of css.matchAll(/([^{}]+)\{/g)) {
      const prelude = m[1].trim();
      if (prelude.startsWith('@')) continue;
      for (const sel of prelude.split(',').map((s) => s.trim())) {
        assert.ok(sel.startsWith(scope) && !/^[0-9a-z_]/i.test(sel.slice(scope.length)), `selector "${sel}" is not scoped under ${scope}`);
      }
    }
  });

  test(`${id}: imports only shared core modules by a relative path (works in Node and the browser)`, () => {
    const src = fs.readFileSync(path.join(DIR, file), 'utf8');
    for (const m of src.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)) {
      assert.match(m[1], /^\.\.\/core\/[a-z-]+\.js$/, `${m[1]}: templates may only import ../core/*.js`);
      assert.ok(fs.existsSync(path.join(DIR, m[1])), `${m[1]} is missing`);
    }
  });

  test(`${id}: css obeys the house rules`, async () => {
    const tpl = await load();
    assert.deepEqual(cssViolations(tpl.css), []);
  });

  test(`${id}: no em or en dashes in defaults, labels, help, options or sample`, async () => {
    const tpl = await load();
    for (const s of strings({ name: tpl.name, fields: tpl.fields, sample: tpl.sample })) {
      assert.ok(!DASHES.test(s), `"${s}" contains an em or en dash`);
    }
  });
}
