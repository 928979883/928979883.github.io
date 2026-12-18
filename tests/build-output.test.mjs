import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSensitiveTerms } from '../scripts/lib/sensitive.mjs';

const dist = fileURLToPath(new URL('../dist', import.meta.url));

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('dist exists and contains built pages', () => {
  assert.ok(existsSync(dist), 'run npm run build before this test');
  const htmls = walk(dist).filter((f) => f.endsWith('.html'));
  assert.ok(htmls.length >= 12, `expected ≥12 html pages, got ${htmls.length}`);
  assert.ok(htmls.some((f) => f.endsWith('index.html')));
  assert.ok(htmls.some((f) => f.includes('projects') && f.endsWith('index.html')));
  assert.ok(htmls.some((f) => f.includes('blog') && f.endsWith('index.html')));
});

test('every page has exactly one canvas', () => {
  for (const f of walk(dist).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(f, 'utf8');
    const count = (html.match(/<canvas\b/g) || []).length;
    assert.equal(count, 1, `${f} has ${count} canvas elements`);
  }
});

test('built output has no sensitive client names', () => {
  const bad = [];
  for (const f of walk(dist).filter((f) => f.endsWith('.html'))) {
    const hits = findSensitiveTerms(readFileSync(f, 'utf8'));
    if (hits.length) bad.push(`${f}: ${hits.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});

test('search index and sitemap are generated', () => {
  assert.ok(existsSync(join(dist, 'pagefind')), 'pagefind index missing');
  assert.ok(existsSync(join(dist, 'sitemap-index.xml')), 'sitemap missing');
  assert.ok(existsSync(join(dist, 'robots.txt')), 'robots.txt missing');
});
