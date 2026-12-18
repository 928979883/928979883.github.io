import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSensitiveTerms } from '../scripts/lib/sensitive.mjs';

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('detector actually catches a client name', () => {
  assert.ok(findSensitiveTerms('德扬能源').length > 0);
});

test('detector catches an IP address', () => {
  assert.ok(findSensitiveTerms('connect to 192.168.1.10').includes('IP_ADDRESS'));
});

test('no sensitive client names or internal codenames in published files', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  // _posts holds the legacy Jekyll drafts and is git-tracked; scan it too so a
  // public repo cannot leak client names even though Astro no longer builds it.
  const targets = [join(root, 'src'), join(root, '_posts'), join(root, 'README.md'), join(root, 'astro.config.mjs')];
  const files = targets.flatMap((t) => (t.endsWith('.md') || t.endsWith('.mjs') ? [t] : walk(t)));
  const bad = [];
  for (const file of files) {
    if (file.includes(`${'node_modules'}`) || file.includes(`${'dist'}`)) continue;
    if (!/\.(md|astro|vue|ts|js|json|mjs)$/.test(file)) continue;
    const hits = findSensitiveTerms(readFileSync(file, 'utf8'));
    if (hits.length) bad.push(`${file}: ${hits.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});
