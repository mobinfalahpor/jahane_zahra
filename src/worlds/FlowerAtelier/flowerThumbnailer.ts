import * as THREE from 'three';
import { FLOWER_BY_ID, type FlowerSpeciesId } from './flowerCatalog';
import {
  getFlowerCenterMaterial,
  getFlowerGeometryBundle,
  getFlowerPetalMaterial,
  getFoliageMaterial,
  getStemMaterial,
} from './flowerGeometry';

const thumbnailCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let disposeTimer: number | null = null;

interface QueuedThumb {
  speciesId: FlowerSpeciesId;
  colorHex: string;
  key: string;
  listeners: Array<(url: string | null) => void>;
}

const pendingMap = new Map<string, QueuedThumb>();
const pendingQueue: QueuedThumb[] = [];
let queueTimer: number | null = null;

function ensureOffscreenStudio(): {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
} | null {
  if (typeof document === 'undefined') return null;
  if (disposeTimer !== null) {
    window.clearTimeout(disposeTimer);
    disposeTimer = null;
  }

  if (!sharedRenderer) {
    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'low-power',
      });
      renderer.setSize(128, 128, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;

      const scene = new THREE.Scene();
      const amb = new THREE.AmbientLight('#fff4eb', 0.85);
      const hemi = new THREE.HemisphereLight('#ffe9dc', '#332d4f', 0.85);
      const key = new THREE.DirectionalLight('#fff2df', 1.65);
      key.position.set(1.5, 2.6, 2.2);
      const rim = new THREE.DirectionalLight('#d9a9c5', 0.75);
      rim.position.set(-1.8, 1.4, -1.6);
      scene.add(amb, hemi, key, rim);

      const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 10);
      camera.position.set(0.14, 0.25, 0.42);
      camera.lookAt(0, 0.05, 0);

      sharedRenderer = renderer;
      sharedScene = scene;
      sharedCamera = camera;
    } catch {
      return null;
    }
  }

  // Auto-dispose offscreen renderer shortly after batch thumbnailing finishes
  disposeTimer = window.setTimeout(() => {
    if (pendingQueue.length === 0) {
      disposeThumbnailStudio();
    }
  }, 1500);

  if (!sharedRenderer || !sharedScene || !sharedCamera) return null;
  return { renderer: sharedRenderer, scene: sharedScene, camera: sharedCamera };
}

export function disposeThumbnailStudio(): void {
  if (queueTimer !== null) {
    window.clearTimeout(queueTimer);
    queueTimer = null;
  }
  pendingQueue.length = 0;
  pendingMap.clear();
  if (disposeTimer !== null) {
    window.clearTimeout(disposeTimer);
    disposeTimer = null;
  }
  if (sharedRenderer) {
    sharedRenderer.dispose();
    sharedRenderer = null;
  }
  sharedScene = null;
  sharedCamera = null;
}

export function getCachedFlowerThumbnail(
  speciesId: FlowerSpeciesId,
  colorHex: string
): string | null {
  return thumbnailCache.get(`${speciesId}:${colorHex}`) ?? null;
}

export function getFlowerThumbnailDataUrl(speciesId: FlowerSpeciesId, colorHex: string): string | null {
  const key = `${speciesId}:${colorHex}`;
  const hit = thumbnailCache.get(key);
  if (hit) return hit;

  const meta = FLOWER_BY_ID[speciesId];
  if (!meta) return null;

  const studio = ensureOffscreenStudio();
  if (!studio) return null;

  const colorObj = meta.colors.find((c) => c.hex.toLowerCase() === colorHex.toLowerCase()) ?? meta.colors[0];
  const innerHex = colorObj?.innerHex ?? colorHex;

  const bundle = getFlowerGeometryBundle(meta.archetype, colorHex, innerHex);
  const group = new THREE.Group();

  const petals = new THREE.Mesh(
    bundle.petalsGeo,
    getFlowerPetalMaterial(meta.archetype, Boolean(bundle.usesSpeckleMap), false, false)
  );
  group.add(petals);

  if (bundle.centerGeo) {
    const center = new THREE.Mesh(
      bundle.centerGeo,
      getFlowerCenterMaterial(Boolean(bundle.isSunflowerDisc), false)
    );
    group.add(center);
  }

  const calyx = new THREE.Mesh(bundle.calyxGeo, getFoliageMaterial(false));
  group.add(calyx);

  const stemGeo = new THREE.CylinderGeometry(meta.stemThickness, meta.stemThickness * 1.05, 0.22, 6);
  stemGeo.translate(0, -0.11, 0);
  const stem = new THREE.Mesh(stemGeo, getStemMaterial());
  group.add(stem);

  // Frame consistently per flower size
  const r = Math.max(0.08, meta.headRadius);
  const camDist = 0.24 + r * 1.45;
  studio.camera.position.set(camDist * 0.42, camDist * 0.78, camDist * 0.92);
  studio.camera.lookAt(0, meta.archetype === 'lavender' || meta.archetype === 'orchid' ? 0.065 : 0.03, 0);
  group.rotation.x = 0.16;

  studio.scene.add(group);
  studio.renderer.render(studio.scene, studio.camera);
  const url = studio.renderer.domElement.toDataURL('image/png');
  studio.scene.remove(group);
  stemGeo.dispose();

  thumbnailCache.set(key, url);
  return url;
}

function processQueueTick(): void {
  queueTimer = null;
  const batchSize = 4;
  for (let i = 0; i < batchSize && pendingQueue.length > 0; i++) {
    const item = pendingQueue.shift()!;
    pendingMap.delete(item.key);
    const url = getFlowerThumbnailDataUrl(item.speciesId, item.colorHex);
    for (const cb of item.listeners) {
      cb(url);
    }
  }
  if (pendingQueue.length > 0) {
    queueTimer = window.setTimeout(processQueueTick, 16);
  }
}

export function requestFlowerThumbnail(
  speciesId: FlowerSpeciesId,
  colorHex: string,
  onReady: (url: string | null) => void
): () => void {
  const key = `${speciesId}:${colorHex}`;
  const cached = thumbnailCache.get(key);
  if (cached) {
    onReady(cached);
    return () => {};
  }

  let entry = pendingMap.get(key);
  if (!entry) {
    entry = { speciesId, colorHex, key, listeners: [] };
    pendingMap.set(key, entry);
    pendingQueue.push(entry);
  }
  entry.listeners.push(onReady);

  if (queueTimer === null) {
    queueTimer = window.setTimeout(processQueueTick, 40);
  }

  return () => {
    if (!entry) return;
    const idx = entry.listeners.indexOf(onReady);
    if (idx !== -1) entry.listeners.splice(idx, 1);
  };
}
