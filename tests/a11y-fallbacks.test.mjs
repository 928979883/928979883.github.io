import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

test('CSS honors the three accessibility preferences and focus-visible', () => {
  const css = readFileSync(fileURLToPath(new URL('../src/styles/global.css', import.meta.url)), 'utf8');
  for (const q of ['prefers-reduced-motion', 'prefers-reduced-transparency', 'prefers-contrast']) {
    assert.match(css, new RegExp(q));
  }
  assert.match(css, /:focus-visible/);
  assert.match(css, /min-width:\s*44px/);
});

test('persistent canvas uses transition:persist', () => {
  const src = readFileSync(fileURLToPath(new URL('../src/components/three/GlobalCanvas.astro', import.meta.url)), 'utf8');
  assert.match(src, /transition:persist/);
  assert.match(src, /data-global-canvas/);
});

test('no app-level theme toggle in nav components', () => {
  for (const name of ['SiteNav.vue', 'MobileTabBar.vue']) {
    const src = readFileSync(fileURLToPath(new URL(`../src/components/vue/${name}`, import.meta.url)), 'utf8');
    assert.doesNotMatch(src, /theme|darkmode|dark-mode|toggleTheme/i, `${name} must not contain a theme toggle`);
  }
});
