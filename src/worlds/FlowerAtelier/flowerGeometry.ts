import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FlowerArchetype } from './flowerCatalog';
import {
  getPetalBumpMap,
  getPetalSurfaceMap,
  getSpeckledPetalMap,
  getSunflowerDiscMap,
} from './atelierTextures';

export interface FlowerGeometryBundle {
  petalsGeo: THREE.BufferGeometry;
  centerGeo: THREE.BufferGeometry | null;
  calyxGeo: THREE.BufferGeometry;
  leafGeo: THREE.BufferGeometry;
  usesSpeckleMap?: boolean;
  isSunflowerDisc?: boolean;
  centerColorHex: string;
}

interface PetalBuildOptions {
  length: number;
  width: number;
  uSegs?: number;
  vSegs?: number;
  cupDepth?: number;
  archCurve?: number;
  tipCurl?: number;
  ruffleAmp?: number;
  ruffleFreq?: number;
  pointedTip?: number; // 0 = rounded, 1 = sharp pointed, -0.35 = heart/notched
  midribRidge?: number;
  baseColor: THREE.Color;
  tipColor: THREE.Color;
  waistBias?: number;
}

const _tmpColor = new THREE.Color();
const bundleCache = new Map<string, FlowerGeometryBundle>();
const materialCache = new Map<string, THREE.Material>();

function markShared<T extends THREE.BufferGeometry | THREE.Material>(obj: T): T {
  obj.userData.shared = true;
  return obj;
}

function preparePart(
  geo: THREE.BufferGeometry,
  colorA: THREE.Color,
  colorB?: THREE.Color
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  const pos = g.attributes.position;
  if (!g.attributes.uv) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = 0.5;
      uvs[i * 2 + 1] = 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  if (!g.attributes.color) {
    const colors = new Float32Array(pos.count * 3);
    const colB = colorB ?? colorA;
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.clamp((pos.getY(i) + 0.05) * 4, 0, 1);
      _tmpColor.copy(colorA).lerp(colB, t);
      colors[i * 3] = _tmpColor.r;
      colors[i * 3 + 1] = _tmpColor.g;
      colors[i * 3 + 2] = _tmpColor.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return g;
}

function safeMerge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) {
    return preparePart(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.Color('#ffffff'));
  }
  if (parts.length === 1) return parts[0];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) {
    return preparePart(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.Color('#ffffff'));
  }
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates an organically curved, cupped, ruffled botanical petal oriented along +Y (length)
 * and spanning X (width), curving in Z.
 */
function createSculptedPetal(opts: PetalBuildOptions): THREE.BufferGeometry {
  const {
    length,
    width,
    uSegs = 6,
    vSegs = 8,
    cupDepth = 0.22,
    archCurve = 0.28,
    tipCurl = 0.16,
    ruffleAmp = 0.04,
    ruffleFreq = 3,
    pointedTip = 0.15,
    midribRidge = 0.02,
    baseColor,
    tipColor,
    waistBias = 0.56,
  } = opts;

  const vertCount = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  let ptr = 0;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = base claw, 1 = tip

    // Botanical width profile: narrow claw -> full belly -> tapered/notched tip
    let env: number;
    if (v < waistBias) {
      const k = v / waistBias;
      env = 0.14 + 0.86 * Math.sin(k * (Math.PI / 2));
    } else {
      const k = (v - waistBias) / (1 - waistBias);
      const taperPow = 0.65 + pointedTip * 1.1;
      env = Math.pow(Math.max(0, Math.cos(k * (Math.PI / 2))), Math.max(0.35, taperPow));
    }

    // Arch along length (outward & slight upward sweep)
    const yBase = v * length;
    const zArch = Math.sin(v * Math.PI * 0.85) * archCurve * length;
    const tipReflex = v > 0.68 ? Math.pow((v - 0.68) / 0.32, 2) * tipCurl * length : 0;

    // Color gradient from deeper inner throat to luminous petal rim
    _tmpColor.copy(baseColor).lerp(tipColor, Math.pow(v, 0.72));

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const uNorm = (u - 0.5) * 2; // -1..1 across petal width

      // Slight heart notch at center tip if pointedTip < 0
      const notch = pointedTip < 0 ? Math.max(0, 1 - Math.abs(uNorm) * 2.2) * (-pointedTip) * Math.pow(v, 3) * length * 0.28 : 0;
      const x = uNorm * (width * 0.5) * env;
      const y = yBase - notch;

      // Transverse cupping + central midrib crease + delicate edge ruffle
      const cup = -(1 - uNorm * uNorm) * cupDepth * length * Math.sin(v * Math.PI * 0.92);
      const ridge = Math.exp(-uNorm * uNorm * 16) * midribRidge * length * (1 - v * 0.4);
      const ruffle =
        v > 0.45
          ? Math.sin(uNorm * Math.PI * ruffleFreq) * ruffleAmp * length * Math.pow((v - 0.45) / 0.55, 1.5)
          : 0;
      const z = zArch + cup + ridge + ruffle - tipReflex;

      positions[ptr * 3] = x;
      positions[ptr * 3 + 1] = y;
      positions[ptr * 3 + 2] = z;

      uvs[ptr * 2] = u;
      uvs[ptr * 2 + 1] = v;

      // Subtle rim brightening
      const edgeBright = 1 + Math.abs(uNorm) * 0.05 * v;
      colors[ptr * 3] = Math.min(1, _tmpColor.r * edgeBright);
      colors[ptr * 3 + 1] = Math.min(1, _tmpColor.g * edgeBright);
      colors[ptr * 3 + 2] = Math.min(1, _tmpColor.b * edgeBright);
      ptr++;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  nonIdx.computeVertexNormals();
  return nonIdx;
}

function transformAndCollect(
  geo: THREE.BufferGeometry,
  pos: [number, number, number],
  rot: [number, number, number],
  scale: [number, number, number] = [1, 1, 1]
): THREE.BufferGeometry {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ'));
  m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(...scale));
  geo.applyMatrix4(m);
  return geo;
}

function buildSerratedLeafPair(leafLen = 0.095, leafW = 0.055): THREE.BufferGeometry {
  const greenBase = new THREE.Color('#3b5f41');
  const greenTip = new THREE.Color('#668d65');
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const leaf = createSculptedPetal({
      length: leafLen,
      width: leafW,
      uSegs: 4,
      vSegs: 6,
      cupDepth: 0.08,
      archCurve: 0.22,
      tipCurl: 0.18,
      ruffleAmp: 0.03,
      ruffleFreq: 5,
      pointedTip: 0.72,
      midribRidge: 0.05,
      baseColor: greenBase,
      tipColor: greenTip,
    });
    transformAndCollect(leaf, [side * 0.008, 0, 0], [0.85, side * 1.45, side * 0.3]);
    parts.push(leaf);
  }
  return safeMerge(parts);
}

function buildCalyxStar(sepals = 5, radius = 0.032): THREE.BufferGeometry {
  const baseC = new THREE.Color('#3c5e41');
  const tipC = new THREE.Color('#5a8059');
  const parts: THREE.BufferGeometry[] = [];
  const cup = preparePart(new THREE.CylinderGeometry(radius * 0.65, radius * 0.28, radius * 0.85, 8), baseC, tipC);
  cup.translate(0, -radius * 0.35, 0);
  parts.push(cup);

  for (let i = 0; i < sepals; i++) {
    const a = (i / sepals) * Math.PI * 2;
    const sepal = createSculptedPetal({
      length: radius * 1.35,
      width: radius * 0.55,
      uSegs: 3,
      vSegs: 4,
      cupDepth: 0.08,
      archCurve: 0.35,
      tipCurl: 0.25,
      pointedTip: 0.9,
      baseColor: baseC,
      tipColor: tipC,
    });
    transformAndCollect(sepal, [Math.sin(a) * radius * 0.4, -radius * 0.08, Math.cos(a) * radius * 0.4], [1.22, a, 0]);
    parts.push(sepal);
  }
  return safeMerge(parts);
}

function buildRoseBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  // 4 concentric spiral tiers (24 sculpted cupped rose petals)
  const tiers = [
    { count: 4, r: 0.011, tilt: 0.24, len: 0.068, w: 0.058, curl: 0.05, mix: 0.15 },
    { count: 6, r: 0.022, tilt: 0.48, len: 0.084, w: 0.075, curl: 0.12, mix: 0.42 },
    { count: 7, r: 0.034, tilt: 0.78, len: 0.096, w: 0.09, curl: 0.24, mix: 0.72 },
    { count: 7, r: 0.044, tilt: 1.06, len: 0.104, w: 0.098, curl: 0.36, mix: 0.96 },
  ];

  let idx = 0;
  for (const tier of tiers) {
    const colA = innerColor.clone().lerp(baseColor, tier.mix * 0.65);
    const colB = innerColor.clone().lerp(baseColor, tier.mix);
    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2 + idx * 0.55;
      const p = createSculptedPetal({
        length: tier.len,
        width: tier.w,
        uSegs: 5,
        vSegs: 7,
        cupDepth: 0.28,
        archCurve: -0.14,
        tipCurl: tier.curl,
        ruffleAmp: 0.028,
        ruffleFreq: 2.5,
        pointedTip: -0.12,
        baseColor: colA,
        tipColor: colB,
      });
      transformAndCollect(
        p,
        [Math.sin(a) * tier.r, idx * 0.004, Math.cos(a) * tier.r],
        [tier.tilt, a, (i % 2 === 0 ? 1 : -1) * 0.08]
      );
      parts.push(p);
      idx++;
    }
  }

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: null,
    calyxGeo: markShared(buildCalyxStar(5, 0.034)),
    leafGeo: markShared(buildSerratedLeafPair(0.09, 0.055)),
    centerColorHex: '#5e7d47',
  };
}

function buildPeonyBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  const tiers = [
    { count: 6, r: 0.015, tilt: 0.25, len: 0.072, w: 0.068, ruffle: 0.06, mix: 0.2 },
    { count: 8, r: 0.026, tilt: 0.52, len: 0.09, w: 0.086, ruffle: 0.07, mix: 0.48 },
    { count: 9, r: 0.038, tilt: 0.82, len: 0.106, w: 0.104, ruffle: 0.08, mix: 0.78 },
    { count: 9, r: 0.048, tilt: 1.12, len: 0.115, w: 0.112, ruffle: 0.06, mix: 1.0 },
  ];
  tiers.forEach((tier, tIdx) => {
    const cA = innerColor.clone().lerp(baseColor, tier.mix * 0.6);
    const cB = innerColor.clone().lerp(baseColor, tier.mix);
    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2 + tIdx * 0.42;
      const p = createSculptedPetal({
        length: tier.len,
        width: tier.w,
        uSegs: 6,
        vSegs: 7,
        cupDepth: 0.34,
        archCurve: -0.18,
        tipCurl: 0.08,
        ruffleAmp: tier.ruffle,
        ruffleFreq: 4,
        pointedTip: -0.18,
        baseColor: cA,
        tipColor: cB,
      });
      transformAndCollect(
        p,
        [Math.sin(a) * tier.r, tIdx * 0.003, Math.cos(a) * tier.r],
        [tier.tilt, a, 0]
      );
      parts.push(p);
    }
  });

  // Fluffy golden stamen ring inside heart
  const centerParts: THREE.BufferGeometry[] = [];
  const goldA = new THREE.Color('#c88b26');
  const goldB = new THREE.Color('#f4d269');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const s = preparePart(new THREE.SphereGeometry(0.007, 6, 5), goldA, goldB);
    s.translate(Math.sin(a) * 0.015, 0.045 + (i % 2) * 0.005, Math.cos(a) * 0.015);
    centerParts.push(s);
  }

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: markShared(safeMerge(centerParts)),
    calyxGeo: markShared(buildCalyxStar(5, 0.038)),
    leafGeo: markShared(buildSerratedLeafPair(0.1, 0.062)),
    centerColorHex: '#f0c954',
  };
}

function buildLilyBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  // 3 inner petals + 3 outer sepals alternating in a dramatic recurved star trumpet
  for (let i = 0; i < 6; i++) {
    const isInner = i % 2 === 0;
    const a = (i / 6) * Math.PI * 2;
    const p = createSculptedPetal({
      length: isInner ? 0.165 : 0.158,
      width: isInner ? 0.072 : 0.056,
      uSegs: 6,
      vSegs: 9,
      cupDepth: 0.14,
      archCurve: 0.34,
      tipCurl: 0.44,
      ruffleAmp: isInner ? 0.045 : 0.025,
      ruffleFreq: 3.5,
      pointedTip: 0.65,
      midribRidge: 0.055,
      baseColor: innerColor,
      tipColor: baseColor,
      waistBias: 0.42,
    });
    transformAndCollect(p, [Math.sin(a) * 0.012, 0.005, Math.cos(a) * 0.012], [0.92, a, 0]);
    parts.push(p);
  }

  // 6 long arched stamens + amber anthers + central stigma
  const centerParts: THREE.BufferGeometry[] = [];
  const filCol = new THREE.Color('#c2d08f');
  const antherCol = new THREE.Color('#a84d1f');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const fil = preparePart(new THREE.CylinderGeometry(0.0022, 0.0032, 0.11, 5), filCol);
    transformAndCollect(fil, [Math.sin(a) * 0.022, 0.052, Math.cos(a) * 0.022], [0.28, a, 0]);
    centerParts.push(fil);

    const anther = preparePart(new THREE.CapsuleGeometry(0.0042, 0.014, 3, 6), antherCol);
    transformAndCollect(anther, [Math.sin(a) * 0.04, 0.102, Math.cos(a) * 0.04], [1.2, a, 0]);
    centerParts.push(anther);
  }
  const pistil = preparePart(new THREE.CylinderGeometry(0.003, 0.004, 0.125, 6), filCol);
  pistil.translate(0, 0.062, 0);
  centerParts.push(pistil);

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: markShared(safeMerge(centerParts)),
    calyxGeo: markShared(buildCalyxStar(3, 0.022)),
    leafGeo: markShared(buildSerratedLeafPair(0.115, 0.036)),
    usesSpeckleMap: true,
    centerColorHex: '#b85c28',
  };
}

function buildTulipBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  // Smooth parabolic cup of 3 inner + 3 outer boat-shaped tepals
  for (let i = 0; i < 6; i++) {
    const isOuter = i % 2 === 1;
    const a = (i / 6) * Math.PI * 2;
    const p = createSculptedPetal({
      length: 0.112,
      width: isOuter ? 0.068 : 0.064,
      uSegs: 6,
      vSegs: 8,
      cupDepth: 0.38,
      archCurve: -0.24,
      tipCurl: -0.05,
      ruffleAmp: 0.01,
      pointedTip: 0.18,
      midribRidge: 0.02,
      baseColor: innerColor,
      tipColor: baseColor,
      waistBias: 0.48,
    });
    transformAndCollect(
      p,
      [Math.sin(a) * (isOuter ? 0.018 : 0.013), 0, Math.cos(a) * (isOuter ? 0.018 : 0.013)],
      [isOuter ? 0.28 : 0.2, a, 0]
    );
    parts.push(p);
  }

  const pistil = preparePart(new THREE.CylinderGeometry(0.006, 0.008, 0.05, 6), new THREE.Color('#dfe3a2'));
  pistil.translate(0, 0.032, 0);

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: markShared(pistil),
    calyxGeo: markShared(buildCalyxStar(3, 0.016)),
    leafGeo: markShared(buildSerratedLeafPair(0.135, 0.044)),
    centerColorHex: '#dfe3a2',
  };
}

function buildSunflowerBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  // Double ring (26) of pointed ribbed ray florets
  const ringDefs = [
    { count: 14, y: 0.008, tilt: 1.24, len: 0.095, w: 0.034 },
    { count: 14, y: 0.002, tilt: 1.38, len: 0.105, w: 0.036 },
  ];
  ringDefs.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.22;
      const p = createSculptedPetal({
        length: ring.len,
        width: ring.w,
        uSegs: 4,
        vSegs: 6,
        cupDepth: 0.1,
        archCurve: 0.18,
        tipCurl: 0.12,
        pointedTip: 0.78,
        midribRidge: 0.04,
        baseColor: baseColor.clone().lerp(innerColor, 0.22),
        tipColor: baseColor,
        waistBias: 0.35,
      });
      transformAndCollect(p, [Math.sin(a) * 0.068, ring.y, Math.cos(a) * 0.068], [ring.tilt, a, 0]);
      parts.push(p);
    }
  });

  // Domed textured seed disc
  const disc = new THREE.CylinderGeometry(0.072, 0.062, 0.022, 24);
  disc.translate(0, 0.012, 0);
  const discReady = preparePart(disc, new THREE.Color('#ffffff'));

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: markShared(discReady),
    calyxGeo: markShared(buildCalyxStar(10, 0.066)),
    leafGeo: markShared(buildSerratedLeafPair(0.115, 0.078)),
    isSunflowerDisc: true,
    centerColorHex: '#5a381b',
  };
}

function buildDaisyBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const p = createSculptedPetal({
      length: 0.078,
      width: 0.022,
      uSegs: 3,
      vSegs: 5,
      cupDepth: 0.06,
      archCurve: 0.14,
      tipCurl: 0.08,
      pointedTip: 0.18,
      baseColor: baseColor.clone().lerp(innerColor, 0.1),
      tipColor: baseColor,
    });
    transformAndCollect(p, [Math.sin(a) * 0.024, 0.006, Math.cos(a) * 0.024], [1.34 + (i % 2) * 0.08, a, 0]);
    parts.push(p);
  }
  const btn = preparePart(
    new THREE.SphereGeometry(0.028, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    innerColor,
    innerColor.clone().offsetHSL(0, 0, 0.1)
  );
  btn.scale(1, 0.65, 1);
  btn.translate(0, 0.008, 0);

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: markShared(btn),
    calyxGeo: markShared(buildCalyxStar(8, 0.026)),
    leafGeo: markShared(buildSerratedLeafPair(0.075, 0.042)),
    centerColorHex: `#${innerColor.getHexString()}`,
  };
}

function buildChrysanthemumBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  // 48 spoon/quill petals radiating into a dense pom-pom dome
  const rings = [
    { count: 6, r: 0.008, y: 0.036, tilt: 0.2, len: 0.042, w: 0.022, mix: 0.15 },
    { count: 10, r: 0.016, y: 0.032, tilt: 0.55, len: 0.056, w: 0.026, mix: 0.42 },
    { count: 14, r: 0.024, y: 0.024, tilt: 0.92, len: 0.072, w: 0.028, mix: 0.72 },
    { count: 16, r: 0.03, y: 0.014, tilt: 1.28, len: 0.082, w: 0.03, mix: 0.98 },
  ];
  rings.forEach((ring, rIdx) => {
    const cA = innerColor.clone().lerp(baseColor, ring.mix * 0.6);
    const cB = innerColor.clone().lerp(baseColor, ring.mix);
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.33;
      const p = createSculptedPetal({
        length: ring.len,
        width: ring.w,
        uSegs: 4,
        vSegs: 6,
        cupDepth: 0.4,
        archCurve: -0.22,
        tipCurl: -0.05,
        pointedTip: 0.12,
        baseColor: cA,
        tipColor: cB,
      });
      transformAndCollect(p, [Math.sin(a) * ring.r, ring.y, Math.cos(a) * ring.r], [ring.tilt, a, 0]);
      parts.push(p);
    }
  });

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: null,
    calyxGeo: markShared(buildCalyxStar(8, 0.032)),
    leafGeo: markShared(buildSerratedLeafPair(0.085, 0.055)),
    centerColorHex: '#69855a',
  };
}

function buildBabysBreathBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const petalParts: THREE.BufferGeometry[] = [];
  const twigParts: THREE.BufferGeometry[] = [];
  const twigBase = new THREE.Color('#668863');
  const twigTip = new THREE.Color('#86a87f');

  // 14 airy starlet clusters on branching fine twigs
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 14; i++) {
    const a = i * golden;
    const rad = 0.025 + ((i % 4) / 4) * 0.075;
    const h = 0.018 + ((i * 7) % 11) * 0.0085;
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;

    // Tiny twig connecting origin to floret
    const twigVec = new THREE.Vector3(cx, h, cz);
    const twigLen = twigVec.length();
    const twig = preparePart(new THREE.CylinderGeometry(0.0014, 0.0022, twigLen, 4), twigBase, twigTip);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), twigVec.clone().normalize());
    const m = new THREE.Matrix4().compose(twigVec.clone().multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    twig.applyMatrix4(m);
    twigParts.push(twig);

    // 5-petal tiny cloud blossom
    for (let pIdx = 0; pIdx < 5; pIdx++) {
      const pa = (pIdx / 5) * Math.PI * 2 + i;
      const pet = createSculptedPetal({
        length: 0.017,
        width: 0.012,
        uSegs: 2,
        vSegs: 3,
        cupDepth: 0.25,
        archCurve: 0.2,
        pointedTip: 0.1,
        baseColor: innerColor,
        tipColor: baseColor,
      });
      transformAndCollect(pet, [cx, h, cz], [1.1, pa, 0]);
      petalParts.push(pet);
    }
  }

  return {
    petalsGeo: markShared(safeMerge(petalParts)),
    centerGeo: null,
    calyxGeo: markShared(safeMerge(twigParts)),
    leafGeo: markShared(buildSerratedLeafPair(0.045, 0.014)),
    centerColorHex: '#e6e8cc',
  };
}

function buildLavenderBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const petalParts: THREE.BufferGeometry[] = [];
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const y = -0.02 + t * 0.165;
    const count = r === rows - 1 ? 3 : 5;
    const ringR = 0.012 * (1 - t * 0.42);
    const colA = innerColor.clone().lerp(baseColor, t * 0.5);
    const colB = baseColor;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + r * 0.65;
      const bud = preparePart(new THREE.CapsuleGeometry(0.0055 * (1 - t * 0.2), 0.011, 3, 5), colA, colB);
      transformAndCollect(bud, [Math.sin(a) * ringR, y, Math.cos(a) * ringR], [0.48, a, 0]);
      petalParts.push(bud);
    }
  }

  return {
    petalsGeo: markShared(safeMerge(petalParts)),
    centerGeo: null,
    calyxGeo: markShared(buildCalyxStar(4, 0.014)),
    leafGeo: markShared(buildSerratedLeafPair(0.078, 0.018)),
    centerColorHex: `#${innerColor.getHexString()}`,
  };
}

function buildOrchidBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const petalParts: THREE.BufferGeometry[] = [];
  const lipParts: THREE.BufferGeometry[] = [];

  // 3 graceful blossoms stepped up an arching raceme
  const blooms = [
    { pos: [0, 0.02, 0.02] as [number, number, number], rot: [0.35, 0, 0] as [number, number, number], scale: 1.0 },
    { pos: [0.028, 0.095, 0.0] as [number, number, number], rot: [0.45, 0.45, -0.1] as [number, number, number], scale: 0.88 },
    { pos: [-0.015, 0.165, -0.02] as [number, number, number], rot: [0.55, -0.35, 0.12] as [number, number, number], scale: 0.76 },
  ];

  for (const bl of blooms) {
    const s = bl.scale;
    // 3 outer sepals + 2 broad butterfly lateral petals
    const angles = [0, 2.15, 4.13, 1.25, 5.03];
    const widths = [0.042, 0.04, 0.04, 0.074, 0.074];
    const lengths = [0.068, 0.064, 0.064, 0.066, 0.066];
    for (let k = 0; k < 5; k++) {
      const pet = createSculptedPetal({
        length: lengths[k] * s,
        width: widths[k] * s,
        uSegs: 5,
        vSegs: 6,
        cupDepth: 0.12,
        archCurve: 0.18,
        tipCurl: 0.16,
        pointedTip: k < 3 ? 0.4 : -0.05,
        baseColor: baseColor.clone().lerp(innerColor, 0.15),
        tipColor: baseColor,
      });
      transformAndCollect(pet, [0, 0, 0], [1.35, angles[k], 0]);
      transformAndCollect(pet, bl.pos, bl.rot);
      petalParts.push(pet);
    }

    // Intricate 3-lobed contrast labellum (lip)
    const lip = createSculptedPetal({
      length: 0.044 * s,
      width: 0.046 * s,
      uSegs: 5,
      vSegs: 5,
      cupDepth: 0.45,
      archCurve: 0.35,
      ruffleAmp: 0.08,
      ruffleFreq: 3,
      pointedTip: 0.25,
      baseColor: innerColor,
      tipColor: innerColor.clone().offsetHSL(0, 0, 0.12),
    });
    transformAndCollect(lip, [0, -0.008 * s, 0.015 * s], [2.1, Math.PI, 0]);
    transformAndCollect(lip, bl.pos, bl.rot);
    lipParts.push(lip);
  }

  return {
    petalsGeo: markShared(safeMerge(petalParts)),
    centerGeo: markShared(safeMerge(lipParts)),
    calyxGeo: markShared(buildCalyxStar(3, 0.014)),
    leafGeo: markShared(buildSerratedLeafPair(0.11, 0.045)),
    usesSpeckleMap: true,
    centerColorHex: `#${innerColor.getHexString()}`,
  };
}

function buildHydrangeaBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const petalParts: THREE.BufferGeometry[] = [];
  const centerParts: THREE.BufferGeometry[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const floretCount = 22;

  for (let i = 0; i < floretCount; i++) {
    const t = i / (floretCount - 1);
    const phi = Math.acos(1 - t * 0.72); // upper hemisphere dome
    const theta = i * golden;
    const r = 0.085;
    const nx = Math.sin(phi) * Math.cos(theta);
    const ny = Math.cos(phi);
    const nz = Math.sin(phi) * Math.sin(theta);

    const pos = new THREE.Vector3(nx * r, ny * r * 0.75 + 0.015, nz * r);
    const normal = new THREE.Vector3(nx, ny, nz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

    const colA = innerColor.clone().lerp(baseColor, 0.4 + (i % 3) * 0.18);
    const colB = baseColor.clone().offsetHSL(((i % 5) - 2) * 0.012, 0, ((i % 3) - 1) * 0.03);

    // 4 papery sepals per floret
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + i * 0.4;
      const sepal = createSculptedPetal({
        length: 0.032,
        width: 0.028,
        uSegs: 3,
        vSegs: 4,
        cupDepth: 0.16,
        archCurve: 0.12,
        pointedTip: 0.05,
        baseColor: colA,
        tipColor: colB,
      });
      transformAndCollect(sepal, [0, 0, 0], [1.22, sa, 0]);
      const m = new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1));
      sepal.applyMatrix4(m);
      petalParts.push(sepal);
    }

    const dot = preparePart(new THREE.SphereGeometry(0.005, 5, 4), new THREE.Color('#eef3c8'));
    dot.translate(pos.x, pos.y, pos.z);
    centerParts.push(dot);
  }

  return {
    petalsGeo: markShared(safeMerge(petalParts)),
    centerGeo: markShared(safeMerge(centerParts)),
    calyxGeo: markShared(buildCalyxStar(6, 0.045)),
    leafGeo: markShared(buildSerratedLeafPair(0.115, 0.072)),
    centerColorHex: '#eef3c8',
  };
}

function buildAlstroemeriaBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const petalParts: THREE.BufferGeometry[] = [];
  const stamenParts: THREE.BufferGeometry[] = [];
  const heads = [
    { pos: [0, 0.02, 0] as [number, number, number], rot: [0.1, 0, 0] as [number, number, number] },
    { pos: [0.042, 0.045, 0.025] as [number, number, number], rot: [0.45, 0.8, 0] as [number, number, number] },
    { pos: [-0.04, 0.035, -0.02] as [number, number, number], rot: [0.4, -1.1, 0] as [number, number, number] },
  ];

  for (const h of heads) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const isUpper = i === 0 || i === 1;
      const p = createSculptedPetal({
        length: 0.068,
        width: isUpper ? 0.03 : 0.036,
        uSegs: 4,
        vSegs: 6,
        cupDepth: 0.16,
        archCurve: 0.25,
        tipCurl: 0.2,
        pointedTip: 0.45,
        baseColor: isUpper ? innerColor : baseColor.clone().lerp(innerColor, 0.25),
        tipColor: baseColor,
      });
      transformAndCollect(p, [0, 0, 0], [0.85, a, 0]);
      transformAndCollect(p, h.pos, h.rot);
      petalParts.push(p);
    }
    const stam = preparePart(new THREE.SphereGeometry(0.008, 6, 5), new THREE.Color('#d9b658'));
    stam.translate(h.pos[0], h.pos[1] + 0.025, h.pos[2]);
    stamenParts.push(stam);
  }

  return {
    petalsGeo: markShared(safeMerge(petalParts)),
    centerGeo: markShared(safeMerge(stamenParts)),
    calyxGeo: markShared(buildCalyxStar(4, 0.02)),
    leafGeo: markShared(buildSerratedLeafPair(0.095, 0.026)),
    usesSpeckleMap: true,
    centerColorHex: '#d9b658',
  };
}

function buildIrisBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const petalParts: THREE.BufferGeometry[] = [];
  const crestParts: THREE.BufferGeometry[] = [];

  // 3 upright arched standards + 3 drooping bearded falls
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const standard = createSculptedPetal({
      length: 0.105,
      width: 0.056,
      uSegs: 5,
      vSegs: 7,
      cupDepth: 0.34,
      archCurve: -0.25,
      ruffleAmp: 0.06,
      ruffleFreq: 3.5,
      pointedTip: 0.12,
      baseColor: baseColor.clone().lerp(new THREE.Color('#2d255e'), 0.25),
      tipColor: baseColor,
    });
    transformAndCollect(standard, [Math.sin(a) * 0.01, 0.015, Math.cos(a) * 0.01], [0.22, a, 0]);
    petalParts.push(standard);

    const fallAngle = a + Math.PI / 3;
    const fall = createSculptedPetal({
      length: 0.112,
      width: 0.064,
      uSegs: 5,
      vSegs: 8,
      cupDepth: 0.14,
      archCurve: 0.42,
      tipCurl: 0.52,
      ruffleAmp: 0.075,
      ruffleFreq: 4,
      pointedTip: 0.08,
      baseColor: baseColor.clone().offsetHSL(0, 0.05, -0.06),
      tipColor: baseColor,
    });
    transformAndCollect(fall, [Math.sin(fallAngle) * 0.014, 0, Math.cos(fallAngle) * 0.014], [1.22, fallAngle, 0]);
    petalParts.push(fall);

    // Golden fuzzy beard ridge on each fall
    const beard = preparePart(new THREE.CapsuleGeometry(0.0055, 0.032, 3, 5), innerColor);
    transformAndCollect(
      beard,
      [Math.sin(fallAngle) * 0.036, 0.018, Math.cos(fallAngle) * 0.036],
      [1.4, fallAngle, 0]
    );
    crestParts.push(beard);
  }

  return {
    petalsGeo: markShared(safeMerge(petalParts)),
    centerGeo: markShared(safeMerge(crestParts)),
    calyxGeo: markShared(buildCalyxStar(3, 0.022)),
    leafGeo: markShared(buildSerratedLeafPair(0.14, 0.028)),
    centerColorHex: `#${innerColor.getHexString()}`,
  };
}

function buildLotusBundle(baseColor: THREE.Color, innerColor: THREE.Color): FlowerGeometryBundle {
  const parts: THREE.BufferGeometry[] = [];
  const rings = [
    { count: 6, r: 0.018, tilt: 0.42, len: 0.085, w: 0.044 },
    { count: 8, r: 0.03, tilt: 0.78, len: 0.102, w: 0.052 },
    { count: 8, r: 0.038, tilt: 1.15, len: 0.11, w: 0.056 },
  ];
  rings.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.35;
      const p = createSculptedPetal({
        length: ring.len,
        width: ring.w,
        uSegs: 5,
        vSegs: 6,
        cupDepth: 0.32,
        archCurve: -0.15,
        pointedTip: 0.65,
        baseColor: innerColor,
        tipColor: baseColor,
      });
      transformAndCollect(p, [Math.sin(a) * ring.r, 0, Math.cos(a) * ring.r], [ring.tilt, a, 0]);
      parts.push(p);
    }
  });
  const pod = preparePart(
    new THREE.CylinderGeometry(0.028, 0.014, 0.032, 12),
    new THREE.Color('#cbe29a'),
    new THREE.Color('#f4e27a')
  );
  pod.translate(0, 0.022, 0);

  return {
    petalsGeo: markShared(safeMerge(parts)),
    centerGeo: markShared(pod),
    calyxGeo: markShared(buildCalyxStar(6, 0.036)),
    leafGeo: markShared(buildSerratedLeafPair(0.095, 0.068)),
    centerColorHex: '#f4e27a',
  };
}

export function getFlowerGeometryBundle(
  archetype: FlowerArchetype,
  colorHex: string,
  innerHex: string
): FlowerGeometryBundle {
  const key = `${archetype}:${colorHex}:${innerHex}`;
  const cached = bundleCache.get(key);
  if (cached) return cached;

  const baseColor = new THREE.Color(colorHex);
  const innerColor = new THREE.Color(innerHex);

  let bundle: FlowerGeometryBundle;
  switch (archetype) {
    case 'rose':
      bundle = buildRoseBundle(baseColor, innerColor);
      break;
    case 'peony':
      bundle = buildPeonyBundle(baseColor, innerColor);
      break;
    case 'lily':
      bundle = buildLilyBundle(baseColor, innerColor);
      break;
    case 'tulip':
      bundle = buildTulipBundle(baseColor, innerColor);
      break;
    case 'sunflower':
      bundle = buildSunflowerBundle(baseColor, innerColor);
      break;
    case 'daisy':
      bundle = buildDaisyBundle(baseColor, innerColor);
      break;
    case 'chrysanthemum':
      bundle = buildChrysanthemumBundle(baseColor, innerColor);
      break;
    case 'babys_breath':
      bundle = buildBabysBreathBundle(baseColor, innerColor);
      break;
    case 'lavender':
      bundle = buildLavenderBundle(baseColor, innerColor);
      break;
    case 'orchid':
      bundle = buildOrchidBundle(baseColor, innerColor);
      break;
    case 'hydrangea':
      bundle = buildHydrangeaBundle(baseColor, innerColor);
      break;
    case 'alstroemeria':
      bundle = buildAlstroemeriaBundle(baseColor, innerColor);
      break;
    case 'iris':
      bundle = buildIrisBundle(baseColor, innerColor);
      break;
    case 'lotus':
      bundle = buildLotusBundle(baseColor, innerColor);
      break;
  }

  bundleCache.set(key, bundle);
  return bundle;
}

export function getFlowerPetalMaterial(
  archetype: FlowerArchetype,
  usesSpeckleMap: boolean,
  enablePhysicalSheen: boolean,
  selected: boolean
): THREE.Material {
  const key = `petal:${archetype}:${usesSpeckleMap ? 1 : 0}:${enablePhysicalSheen ? 1 : 0}:${selected ? 1 : 0}`;
  const existing = materialCache.get(key);
  if (existing) return existing;

  const map = usesSpeckleMap ? getSpeckledPetalMap() : getPetalSurfaceMap();
  const bumpMap = getPetalBumpMap();

  const isVelvet = archetype === 'rose' || archetype === 'peony' || archetype === 'iris';
  const isWaxy = archetype === 'orchid' || archetype === 'tulip' || archetype === 'lotus';

  const common = {
    vertexColors: true,
    map,
    bumpMap,
    bumpScale: 0.004,
    roughness: isVelvet ? 0.62 : isWaxy ? 0.34 : 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: selected ? new THREE.Color('#D6B875') : new THREE.Color('#000000'),
    emissiveIntensity: selected ? 0.22 : 0,
  };

  const mat = enablePhysicalSheen
    ? new THREE.MeshPhysicalMaterial({
        ...common,
        sheen: isVelvet ? 0.75 : 0.35,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#fff5f0'),
        clearcoat: isWaxy ? 0.22 : 0.04,
        clearcoatRoughness: 0.45,
      })
    : new THREE.MeshStandardMaterial(common);

  markShared(mat);
  materialCache.set(key, mat);
  return mat;
}

export function getFlowerCenterMaterial(isSunflowerDisc: boolean, selected: boolean): THREE.Material {
  const key = `center:${isSunflowerDisc ? 'sun' : 'std'}:${selected ? 1 : 0}`;
  const existing = materialCache.get(key);
  if (existing) return existing;

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: !isSunflowerDisc,
    map: isSunflowerDisc ? getSunflowerDiscMap() : null,
    roughness: isSunflowerDisc ? 0.85 : 0.55,
    metalness: 0.02,
    emissive: selected ? new THREE.Color('#D6B875') : new THREE.Color('#000000'),
    emissiveIntensity: selected ? 0.18 : 0,
  });

  markShared(mat);
  materialCache.set(key, mat);
  return mat;
}

export function getFoliageMaterial(selected = false): THREE.Material {
  const key = `foliage:${selected ? 1 : 0}`;
  const existing = materialCache.get(key);
  if (existing) return existing;

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.64,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: selected ? new THREE.Color('#95b88f') : new THREE.Color('#000000'),
    emissiveIntensity: selected ? 0.14 : 0,
  });

  markShared(mat);
  materialCache.set(key, mat);
  return mat;
}

export function getStemMaterial(): THREE.Material {
  const key = 'stem-std';
  const existing = materialCache.get(key);
  if (existing) return existing;

  const mat = new THREE.MeshStandardMaterial({
    color: '#4e734e',
    roughness: 0.68,
    metalness: 0.02,
  });
  markShared(mat);
  materialCache.set(key, mat);
  return mat;
}
