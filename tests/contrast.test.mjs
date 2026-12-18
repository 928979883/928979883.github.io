import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collectTextPairs, contrastRatio } from '../scripts/lib/color.mjs';

const cssPath = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));

test('all text pairs reach 4.5:1 in light and dark', () => {
  const css = readFileSync(cssPath, 'utf8');
  const { light, dark } = collectTextPairs(css);
  for (const scheme of ['light', 'dark']) {
    for (const { name, fg, bg } of scheme === 'light' ? light : dark) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, `${scheme} ${name}: ${ratio.toFixed(2)}:1 < 4.5:1`);
    }
  }
});
