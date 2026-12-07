import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssViolations, DASHES } from './house-rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });
}

test('the checker catches what it should', () => {
  assert.deepEqual(cssViolations('.a { letter-spacing: 0.02em }'), ['letter-spacing: 0.02em']);
  assert.deepEqual(cssViolations('.a { letter-spacing: 2px }'), ['letter-spacing: 2px']);
  assert.deepEqual(cssViolations('.a { letter-spacing: -0.01em; letter-spacing: 0 }'), []);
  assert.equal(cssViolations('.a { text-shadow: 0 0 20px red }').length, 1);
  assert.equal(cssViolations('.a { box-shadow: 0 2px 12px rgba(0, 0, 0, .5) }').length, 1);
  assert.deepEqual(cssViolations('.a { box-shadow: 0 4px 0 #000, inset 0 0 0 1px rgba(255,255,255,.1) }'), []);
  assert.equal(cssViolations('.a { filter: drop-shadow(0 0 8px red) }').length, 1);
  assert.deepEqual(cssViolations('.a { filter: grayscale(1) }'), []);
  assert.equal(cssViolations('.a { background: radial-gradient(circle, #fff, #000) }').length, 1);
  assert.deepEqual(cssViolations('.post .halftone { background-image: radial-gradient(circle, #fff 2px, transparent 3px) }', { allowHalftone: true }), []);
  assert.ok(DASHES.test('a ' + String.fromCharCode(0x2014) + ' b'));
  assert.ok(!DASHES.test('a - b'));
});

test('shared and editor css obey the house rules', () => {
  for (const rel of ['public/styles/base.css', 'public/editor.css']) {
    const css = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.deepEqual(cssViolations(css, { allowHalftone: rel.endsWith('base.css') }), [], rel);
  }
});

test('no em or en dashes in any source, page or readme', () => {
  const files = [
    ...walk(path.join(ROOT, 'public')),
    ...walk(path.join(ROOT, 'lib')),
    path.join(ROOT, 'server.js'),
    path.join(ROOT, 'README.md'),
  ].filter((f) => /\.(js|html|css|md)$/.test(f));
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    const line = text.split('\n').findIndex((l) => DASHES.test(l));
    assert.equal(line, -1, `${path.relative(ROOT, f)}:${line + 1} has an em or en dash`);
  }
});

test('inline styles in pages and scripts have no positive letter-spacing', () => {
  for (const f of walk(path.join(ROOT, 'public')).filter((p) => /\.(js|html)$/.test(p))) {
    const text = fs.readFileSync(f, 'utf8');
    assert.deepEqual(cssViolations(text).filter((v) => v.startsWith('letter-spacing')), [], path.relative(ROOT, f));
  }
});
