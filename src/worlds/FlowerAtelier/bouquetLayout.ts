import * as THREE from 'three';
import type { BouquetFlowerInstance } from '../../core/types';
import { FLOWER_BY_ID, type BouquetStyleId, type FlowerSpeciesId } from './flowerCatalog';

export const BINDING_POINT_Y = 0.25;
export const BASE_CROWN_Y = 0.58;

/**
 * Generates aesthetically balanced 3D positions & rotations for flowers in a bouquet
 * using golden-angle phyllotaxis and style-specific silhouette curves.
 */
export function computeBouquetArrangement(
  flowers: BouquetFlowerInstance[],
  style: BouquetStyleId,
  density: number,
  bouquetScale: number
): BouquetFlowerInstance[] {
  const n = flowers.length;
  if (n === 0) return [];

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const spreadFactor = (1.18 - Math.min(0.55, (density - 0.6) * 0.65)) * bouquetScale;

  // Put larger focal flowers toward inner-center & fillers/spikes toward outer/higher tiers
  const ranked = flowers
    .map((f, origIdx) => {
      const meta = FLOWER_BY_ID[f.speciesId as FlowerSpeciesId];
      const priority = meta?.isFiller ? 2 : meta?.stemHeightBias && meta.stemHeightBias > 0.09 ? 0 : 1;
      return { f, origIdx, priority };
    })
    .sort((a, b) => a.priority - b.priority || a.origIdx - b.origIdx);

  const arrangedByOrig = new Array<BouquetFlowerInstance>(n);

  ranked.forEach((entry, i) => {
    const { f, origIdx } = entry;
    const meta = FLOWER_BY_ID[f.speciesId as FlowerSpeciesId];
    const t = n === 1 ? 0 : i / Math.max(1, n - 1); // 0 = focal center, 1 = outer ring
    const theta = i * goldenAngle + (style === 'wildflower' ? Math.sin(i * 1.9) * 0.35 : 0);

    let radius = 0;
    let y = BASE_CROWN_Y;
    let tilt = 0;
    let yaw = theta;

    switch (style) {
      case 'classic_round': {
        radius = Math.sqrt(t) * 0.26 * spreadFactor;
        const domeDrop = (1 - Math.cos(t * Math.PI * 0.48)) * 0.14;
        y = BASE_CROWN_Y + 0.08 * bouquetScale - domeDrop + (meta?.stemHeightBias ?? 0) * 0.35;
        tilt = Math.sqrt(t) * 0.62;
        break;
      }
      case 'romantic_loose': {
        const organicWave = Math.sin(i * 2.3) * 0.045;
        radius = (Math.pow(t, 0.62) * 0.31 + Math.abs(organicWave) * 0.5) * spreadFactor;
        y =
          BASE_CROWN_Y +
          0.11 * bouquetScale -
          t * 0.12 +
          organicWave +
          (meta?.stemHeightBias ?? 0) * 0.65;
        tilt = 0.15 + t * 0.68 + Math.cos(i * 1.7) * 0.08;
        break;
      }
      case 'vertical_elegant': {
        // Tall architectural silhouette: focal spikes rise up, base blooms cluster gently lower
        radius = Math.pow(t, 0.72) * 0.2 * spreadFactor;
        y =
          BASE_CROWN_Y +
          0.26 * bouquetScale -
          t * 0.28 +
          (meta?.stemHeightBias ?? 0) * 0.85;
        tilt = 0.08 + t * 0.44;
        break;
      }
      case 'wildflower': {
        radius = (0.04 + Math.sqrt(t) * 0.33) * spreadFactor;
        const stagger = ((i * 5) % 4) * 0.045 - 0.04;
        y =
          BASE_CROWN_Y +
          0.13 * bouquetScale -
          t * 0.11 +
          stagger +
          (meta?.stemHeightBias ?? 0) * 0.75;
        tilt = 0.22 + t * 0.74;
        break;
      }
      case 'luxury_dense': {
        radius = Math.sqrt(t) * 0.22 * Math.max(0.75, spreadFactor * 0.88);
        const lushDome = Math.pow(t, 1.15) * 0.15;
        y = BASE_CROWN_Y + 0.07 * bouquetScale - lushDome + (meta?.stemHeightBias ?? 0) * 0.22;
        tilt = Math.sqrt(t) * 0.54;
        break;
      }
      case 'minimalist': {
        // Sculptural negative-space steps
        radius = (i === 0 ? 0.02 : 0.08 + t * 0.16) * spreadFactor;
        y = BASE_CROWN_Y + (0.2 - t * 0.22) * bouquetScale + (meta?.stemHeightBias ?? 0) * 0.5;
        tilt = i === 0 ? 0.08 : 0.24 + t * 0.36;
        break;
      }
    }

    const x = Math.sin(theta) * radius;
    const z = Math.cos(theta) * radius;

    // Orient flower head outward from bouquet core
    const rx = Math.cos(theta) * tilt;
    const rz = -Math.sin(theta) * tilt;

    arrangedByOrig[origIdx] = {
      ...f,
      position: [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(z.toFixed(4))],
      rotation: [Number(rx.toFixed(4)), Number(yaw.toFixed(4)), Number(rz.toFixed(4))],
      heightOffset: 0,
    };
  });

  return arrangedByOrig;
}

/**
 * Generates a curved 3D stem running smoothly from the flower head base,
 * converging through the tied florist waist (y = BINDING_POINT_Y), and fanning out cleanly at the bottom.
 */
export function createCurvedStemGeometry(
  headPos: [number, number, number],
  thickness: number
): THREE.BufferGeometry {
  const [hx, hy, hz] = headPos;

  // Waist crossing point (tightly bundled near center)
  const wx = hx * 0.18;
  const wz = hz * 0.18;

  // Cut bottom end fans out oppositely across the binding point (authentic hand-tied spiral!)
  const bx = -hx * 0.34;
  const by = 0.015;
  const bz = -hz * 0.34;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hx, hy - 0.01, hz),
    new THREE.Vector3(hx * 0.55, (hy + BINDING_POINT_Y) * 0.5, hz * 0.55),
    new THREE.Vector3(wx, BINDING_POINT_Y, wz),
    new THREE.Vector3(bx, by, bz),
  ]);

  return new THREE.TubeGeometry(curve, 14, thickness, 7, false);
}
