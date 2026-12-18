import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSceneProfile } from '../src/lib/scene-tier.ts';

test('reduced motion forces static fallback', () => {
  const p = resolveSceneProfile({ gpuTier: 'high', reducedMotion: true, reducedTransparency: false, viewportWidth: 1440 });
  assert.equal(p.staticFallback, true);
  assert.equal(p.particleCount, 0);
});

test('low tier and narrow viewport reduce load', () => {
  const p = resolveSceneProfile({ gpuTier: 'low', reducedMotion: false, reducedTransparency: false, viewportWidth: 390 });
  assert.equal(p.postprocessing, false);
  assert.ok(p.particleCount <= 600);
  assert.equal(p.dpr, 1);
});

test('high tier on wide viewport enables full scene', () => {
  const p = resolveSceneProfile({ gpuTier: 'high', reducedMotion: false, reducedTransparency: false, viewportWidth: 1440 });
  assert.equal(p.staticFallback, false);
  assert.equal(p.postprocessing, true);
  assert.ok(p.particleCount >= 4000);
});

test('reduced transparency also forces static fallback', () => {
  const p = resolveSceneProfile({ gpuTier: 'medium', reducedMotion: false, reducedTransparency: true, viewportWidth: 1440 });
  assert.equal(p.staticFallback, true);
  assert.equal(p.particleCount, 0);
});
