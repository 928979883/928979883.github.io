export type GpuTier = 'high' | 'medium' | 'low';

export interface SceneInput {
  gpuTier: GpuTier;
  reducedMotion: boolean;
  reducedTransparency: boolean;
  viewportWidth: number;
}

export interface SceneProfile {
  particleCount: number;
  postprocessing: boolean;
  dpr: number;
  staticFallback: boolean;
}

export function resolveSceneProfile(input: SceneInput): SceneProfile {
  const { gpuTier, reducedMotion, reducedTransparency, viewportWidth } = input;

  if (reducedMotion || reducedTransparency || viewportWidth < 640) {
    return { particleCount: 0, postprocessing: false, dpr: 1, staticFallback: true };
  }

  switch (gpuTier) {
    case 'high':
      return { particleCount: 4200, postprocessing: true, dpr: 2, staticFallback: false };
    case 'medium':
      return { particleCount: 1800, postprocessing: false, dpr: 1.5, staticFallback: false };
    default:
      return { particleCount: 600, postprocessing: false, dpr: 1, staticFallback: false };
  }
}

export function detectGpuTier(): GpuTier {
  if (typeof navigator === 'undefined') return 'low';
  const cores = navigator.hardwareConcurrency ?? 2;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (cores >= 8 && memory >= 8) return 'high';
  if (cores >= 4 && memory >= 4) return 'medium';
  return 'low';
}
