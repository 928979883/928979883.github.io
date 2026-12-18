import * as THREE from 'three';
import { detectGpuTier, resolveSceneProfile, type SceneProfile } from '../../lib/scene-tier';

export type SceneName = 'home' | 'projects' | 'blog' | 'article' | 'about';

const SCENE_TINT: Record<SceneName, number> = {
  home: 0x0a84ff,
  projects: 0x5e5ce6,
  blog: 0x30d158,
  article: 0x8e8e93,
  about: 0xff9f0a,
};

// Per-page camera resting position: gives each page a distinct spatial pose so a
// transition reads as movement, not just a color swap.
const SCENE_POSE: Record<SceneName, { x: number; y: number; z: number }> = {
  home: { x: 0, y: 0, z: 14 },
  projects: { x: -2.5, y: 0.5, z: 13 },
  blog: { x: 2.5, y: -0.5, z: 13 },
  article: { x: 0, y: 1.5, z: 15 },
  about: { x: -1.5, y: -1, z: 14 },
};

export class SceneManager {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private points: THREE.Points;
  private rig: THREE.Group;
  private rigLines: THREE.LineBasicMaterial;
  private rigRing: THREE.MeshBasicMaterial;
  private profile: SceneProfile;
  private current: SceneName = 'home';
  private targetPos = new THREE.Vector3(0, 0, 14);
  private pointer = new THREE.Vector2(0, 0);
  private scrollProgress = 0;
  private raf = 0;
  private running = false;
  private transitioning = false;
  private reduceMotionQuery: MediaQueryList;
  private onReduceMotionChange = (e: MediaQueryListEvent) => {
    this.profile = { ...this.profile, ...resolveSceneProfile({
      gpuTier: detectGpuTier(),
      reducedMotion: e.matches,
      reducedTransparency: window.matchMedia('(prefers-reduced-transparency: reduce)').matches,
      viewportWidth: window.innerWidth,
    }) };
    this.points.visible = !this.profile.staticFallback;
    this.rig.visible = !this.profile.staticFallback;
    if (this.profile.staticFallback) this.stop(); else this.start();
  };

  constructor(canvas: HTMLCanvasElement) {
    this.profile = resolveSceneProfile({
      gpuTier: detectGpuTier(),
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      reducedTransparency: window.matchMedia('(prefers-reduced-transparency: reduce)').matches,
      viewportWidth: window.innerWidth,
    });

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.profile.dpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.copy(this.targetPos);

    const count = this.profile.particleCount || 1;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: SCENE_TINT.home,
      size: 0.11,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.points = new THREE.Points(geometry, material);
    this.scene.add(this.points);

    this.rig = new THREE.Group();
    this.rigLines = new THREE.LineBasicMaterial({
      color: SCENE_TINT.home,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.rig.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.6, 1)), this.rigLines));
    this.rigRing = new THREE.MeshBasicMaterial({
      color: SCENE_TINT.home,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.014, 3, 96), this.rigRing);
    ring.rotation.x = Math.PI / 2.4;
    this.rig.add(ring);
    this.rig.visible = !this.profile.staticFallback;
    this.scene.add(this.rig);

    this.reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reduceMotionQuery.addEventListener('change', this.onReduceMotionChange);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointerMove);
    this.points.visible = !this.profile.staticFallback;
    this.rig.visible = !this.profile.staticFallback;
    (this.points.material as THREE.PointsMaterial).color.setHex(SCENE_TINT[this.current]);
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  };

  private onPointerMove = (e: PointerEvent) => {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  };

  setScene(name: SceneName, immediate = false) {
    this.current = name;
    (this.points.material as THREE.PointsMaterial).color.setHex(SCENE_TINT[name]);
    this.rigLines.color.setHex(SCENE_TINT[name]);
    this.rigRing.color.setHex(SCENE_TINT[name]);
    const pose = SCENE_POSE[name];
    this.targetPos.set(pose.x, pose.y, pose.z);
    if (immediate || this.profile.staticFallback) {
      this.camera.position.copy(this.targetPos);
    }
  }

  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }

  setScrollProgress(p: number) {
    this.scrollProgress = Math.max(0, Math.min(1, p));
  }

  transitionTo(name: SceneName, durationMs = 350) {
    this.setScene(name);
    const from = this.camera.position.clone();
    const pose = SCENE_POSE[name];
    const to = new THREE.Vector3(pose.x, pose.y, pose.z - this.scrollProgress * 3);
    if (this.profile.staticFallback) {
      this.camera.position.copy(to);
      this.renderer.render(this.scene, this.camera);
      return;
    }
    // Pause the persistent loop's z-writing/render while the transition owns the
    // camera, otherwise two rAF loops fight over camera.z and cause jitter.
    this.transitioning = true;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(from, to, eased);
      this.renderer.render(this.scene, this.camera);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        this.transitioning = false;
      }
    };
    requestAnimationFrame(step);
  }

  start() {
    if (this.running || this.profile.staticFallback) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.points.rotation.y += 0.0004;
      this.points.rotation.x = this.pointer.y * 0.08;
      this.points.rotation.z = this.pointer.x * 0.05;
      this.rig.rotation.y -= 0.0009;
      this.rig.rotation.x += 0.0003;
      // While transitionTo() animates the camera, skip z-writing and rendering so
      // the two loops don't fight over camera.z (visible jitter on page swaps).
      if (!this.transitioning) {
        // Scroll parallax: nudge camera z toward the scene pose offset by scroll progress,
        // giving a subtle depth shift as the reader moves down the page.
        const pose = SCENE_POSE[this.current];
        const targetZ = pose.z - this.scrollProgress * 3;
        this.camera.position.z += (targetZ - this.camera.position.z) * 0.06;
        this.renderer.render(this.scene, this.camera);
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.reduceMotionQuery.removeEventListener('change', this.onReduceMotionChange);
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
    this.rig.traverse((obj) => {
      const node = obj as THREE.Mesh | THREE.LineSegments;
      node.geometry?.dispose();
      const material = node.material;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material?.dispose();
    });
    this.renderer.dispose();
  }
}
