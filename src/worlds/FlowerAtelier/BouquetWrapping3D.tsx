import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { BouquetWrappingConfig } from '../../core/types';
import {
  RIBBON_STYLES,
  WRAPPING_PAPERS,
  type FinishingAccentId,
  type GreeneryStyleId,
} from './flowerCatalog';
import { BINDING_POINT_Y } from './bouquetLayout';
import { createMessageCardTexture, getWrappingPaperTexture } from './atelierTextures';

/**
 * Generates an organic pleated flared florist paper sheet geometry wrapping around the bouquet.
 */
function buildFlaredPaperConeGeometry(
  topRadius: number,
  waistRadius: number,
  bottomRadius: number,
  height: number,
  pleats = 14,
  pleatAmp = 0.024,
  arcStart = -Math.PI * 0.1,
  arcLength = Math.PI * 2.15,
  topSkewBack = 0.09
): THREE.BufferGeometry {
  const uSegs = 44;
  const vSegs = 12;
  const count = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];

  let ptr = 0;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = bottom flare, 0.34 = tied waist, 1 = top ruffled collar
    const y = v * height;

    // Waist pinch around v = 0.34
    let r: number;
    if (v < 0.34) {
      const k = (0.34 - v) / 0.34;
      r = THREE.MathUtils.lerp(waistRadius, bottomRadius, Math.pow(k, 1.35));
    } else {
      const k = (v - 0.34) / 0.66;
      r = THREE.MathUtils.lerp(waistRadius, topRadius, Math.pow(k, 0.85));
    }

    const pleatScale = v < 0.34 ? (0.34 - v) * 0.7 : Math.pow((v - 0.34) / 0.66, 1.15);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = arcStart + u * arcLength;

      // Spiraling overlap so edges wrap convincingly rather than pinch flat
      const overlapShift = u * 0.012;
      const wave = Math.sin(u * Math.PI * pleats) * pleatAmp * pleatScale;
      const curR = r + wave + overlapShift;

      // Back edge rises higher like real Korean/European florist paper folds
      const backLift = Math.max(0, -Math.cos(theta)) * topSkewBack * Math.max(0, (v - 0.34) / 0.66);
      const x = Math.sin(theta) * curR;
      const z = Math.cos(theta) * curR;

      positions[ptr * 3] = x;
      positions[ptr * 3 + 1] = y + backLift;
      positions[ptr * 3 + 2] = z;

      uvs[ptr * 2] = u;
      uvs[ptr * 2 + 1] = v;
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
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildRibbonLoopGeometry(scale = 1, width = 0.026): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.055 * scale, 0.032 * scale, 0.018 * scale),
    new THREE.Vector3(0.088 * scale, 0.008 * scale, 0.006 * scale),
    new THREE.Vector3(0.06 * scale, -0.024 * scale, 0.015 * scale),
    new THREE.Vector3(0, -0.004 * scale, 0.004 * scale),
  ]);
  const geo = new THREE.TubeGeometry(curve, 22, width * 0.42, 8, false);
  geo.scale(1, 0.85, 0.38);
  return geo;
}

function buildRibbonTailGeometry(side: number, scale = 1, width = 0.022): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.004),
    new THREE.Vector3(side * 0.03 * scale, -0.055 * scale, 0.024 * scale),
    new THREE.Vector3(side * 0.058 * scale, -0.125 * scale, 0.032 * scale),
    new THREE.Vector3(side * 0.072 * scale, -0.185 * scale, 0.02 * scale),
  ]);
  const geo = new THREE.TubeGeometry(curve, 18, width * 0.42, 6, false);
  geo.scale(1, 1, 0.3);
  return geo;
}

function GreeneryCollar3D({
  greenery,
  scale,
}: {
  greenery: GreeneryStyleId;
  scale: number;
}) {
  const fronds = useMemo(() => {
    if (greenery === 'none') return [];
    const count = greenery === 'eucalyptus' ? 10 : greenery === 'fern' ? 9 : 11;
    return Array.from({ length: count }).map((_, i) => {
      const a = (i / count) * Math.PI * 2 + 0.2;
      const tilt = 0.58 + (i % 3) * 0.14;
      const len = greenery === 'fern' ? 0.3 : 0.25;
      return { a, tilt, len, i };
    });
  }, [greenery]);

  if (greenery === 'none') return null;

  const leafColor =
    greenery === 'eucalyptus' ? '#7b9c89' : greenery === 'fern' ? '#4f7a4c' : '#587851';

  return (
    <group position={[0, BINDING_POINT_Y + 0.15, 0]} scale={scale}>
      {fronds.map((f) => (
        <group key={f.i} rotation={[0, f.a, 0]}>
          <group rotation={[f.tilt, 0, 0]}>
            {/* Branch stem */}
            <mesh position={[0, f.len * 0.48, 0]}>
              <cylinderGeometry args={[0.003, 0.005, f.len, 5]} />
              <meshStandardMaterial color="#466345" roughness={0.75} />
            </mesh>
            {/* Layered botanical leaves */}
            {[0.25, 0.45, 0.65, 0.85].map((frac, lIdx) => (
              <group key={lIdx} position={[0, f.len * frac, 0]}>
                <mesh
                  position={[0.022 * (1 - frac * 0.25), 0, 0]}
                  rotation={[0.25, 0, -0.55]}
                  scale={greenery === 'fern' ? [1.25, 0.35, 0.7] : [0.88, 0.18, 0.88]}
                >
                  <sphereGeometry args={[0.026, 8, 6]} />
                  <meshStandardMaterial color={leafColor} roughness={0.62} />
                </mesh>
                <mesh
                  position={[-0.022 * (1 - frac * 0.25), 0.01, 0]}
                  rotation={[0.25, 0, 0.55]}
                  scale={greenery === 'fern' ? [1.25, 0.35, 0.7] : [0.88, 0.18, 0.88]}
                >
                  <sphereGeometry args={[0.026, 8, 6]} />
                  <meshStandardMaterial color={leafColor} roughness={0.62} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

function FinishingAccents3D({
  accent,
  scale,
}: {
  accent: FinishingAccentId;
  scale: number;
}) {
  if (accent === 'none') return null;

  if (accent === 'pearl_pins') {
    return (
      <group position={[0, 0.56, 0]} scale={scale}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          return (
            <mesh
              key={i}
              position={[Math.sin(a) * 0.11, 0.03 + (i % 2) * 0.04, Math.cos(a) * 0.11]}
            >
              <sphereGeometry args={[0.012, 10, 10]} />
              <meshPhysicalMaterial
                color="#fbf7f0"
                roughness={0.14}
                metalness={0.05}
                clearcoat={1}
                clearcoatRoughness={0.1}
              />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (accent === 'wax_seal') {
    return (
      <group position={[0, BINDING_POINT_Y + 0.02, 0.072 * scale]} scale={scale}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.028, 0.009, 16]} />
          <meshStandardMaterial color="#b98b3e" metalness={0.62} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.015, 0.003, 6, 16]} />
          <meshStandardMaterial color="#e0c276" metalness={0.75} roughness={0.22} />
        </mesh>
      </group>
    );
  }

  // baby_star_twigs
  return (
    <group position={[0, 0.58, 0]} scale={scale}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0, 0.08, 0.16]} rotation={[0.45, 0, 0]}>
              <octahedronGeometry args={[0.011, 0]} />
              <meshStandardMaterial
                color="#f5e2a4"
                emissive="#d6b875"
                emissiveIntensity={0.85}
                metalness={0.6}
                roughness={0.2}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export const BouquetWrapping3D: React.FC<{
  wrapping: BouquetWrappingConfig;
  bouquetScale: number;
  enablePhysicalSheen: boolean;
  isEmpty: boolean;
}> = ({ wrapping, bouquetScale, enablePhysicalSheen, isEmpty }) => {
  const paperMeta = useMemo(
    () => WRAPPING_PAPERS.find((p) => p.id === wrapping.paperStyle) ?? WRAPPING_PAPERS[0],
    [wrapping.paperStyle]
  );
  const ribbonMeta = useMemo(
    () => RIBBON_STYLES.find((r) => r.id === wrapping.ribbonStyle) ?? RIBBON_STYLES[0],
    [wrapping.ribbonStyle]
  );

  const outerPaperGeo = useMemo(
    () => buildFlaredPaperConeGeometry(0.32, 0.068, 0.135, 0.58, 12, 0.022, -Math.PI * 0.12, Math.PI * 2.2, 0.11),
    []
  );
  const innerPaperGeo = useMemo(
    () => buildFlaredPaperConeGeometry(0.28, 0.06, 0.115, 0.61, 16, 0.016, 0.15, Math.PI * 2.1, 0.08),
    []
  );

  const ribbonLoopGeo = useMemo(
    () => buildRibbonLoopGeometry(ribbonMeta.scale, wrapping.ribbonStyle === 'thin_cord' ? 0.012 : 0.026),
    [ribbonMeta.scale, wrapping.ribbonStyle]
  );
  const ribbonTailLeftGeo = useMemo(
    () => buildRibbonTailGeometry(-1, ribbonMeta.scale, wrapping.ribbonStyle === 'thin_cord' ? 0.01 : 0.021),
    [ribbonMeta.scale, wrapping.ribbonStyle]
  );
  const ribbonTailRightGeo = useMemo(
    () => buildRibbonTailGeometry(1, ribbonMeta.scale, wrapping.ribbonStyle === 'thin_cord' ? 0.01 : 0.021),
    [ribbonMeta.scale, wrapping.ribbonStyle]
  );

  useEffect(() => {
    return () => {
      outerPaperGeo.dispose();
      innerPaperGeo.dispose();
    };
  }, [outerPaperGeo, innerPaperGeo]);

  useEffect(() => {
    return () => {
      ribbonLoopGeo.dispose();
      ribbonTailLeftGeo.dispose();
      ribbonTailRightGeo.dispose();
    };
  }, [ribbonLoopGeo, ribbonTailLeftGeo, ribbonTailRightGeo]);

  const cardTex = useMemo(() => {
    if (!wrapping.hasCard) return null;
    return createMessageCardTexture(wrapping.cardText);
  }, [wrapping.hasCard, wrapping.cardText]);

  useEffect(() => {
    return () => {
      cardTex?.dispose();
    };
  }, [cardTex]);

  const paperMap = useMemo(() => getWrappingPaperTexture(paperMeta.pattern), [paperMeta.pattern]);

  if (isEmpty) return null;

  const ribbonColor = wrapping.ribbonColor || '#d6b875';
  const showInnerLayer = Boolean(paperMeta.layered || paperMeta.translucent);

  return (
    <group>
      {/* Greenery collar around flowers */}
      <GreeneryCollar3D greenery={wrapping.greenery} scale={bouquetScale} />

      {/* Outer & Inner 3D Sculpted Wrapping Paper */}
      <group position={[0, 0.06, 0]} scale={[bouquetScale, 1, bouquetScale]}>
        <mesh geometry={outerPaperGeo} castShadow receiveShadow>
          {paperMeta.translucent && enablePhysicalSheen ? (
            <meshPhysicalMaterial
              color={paperMeta.color}
              map={paperMap}
              roughness={paperMeta.roughness}
              transparent
              opacity={0.76}
              transmission={0.38}
              thickness={0.04}
              side={THREE.DoubleSide}
            />
          ) : (
            <meshStandardMaterial
              color={paperMeta.color}
              map={paperMap}
              roughness={paperMeta.roughness}
              transparent={Boolean(paperMeta.translucent)}
              opacity={paperMeta.translucent ? 0.72 : 1}
              side={THREE.DoubleSide}
            />
          )}
        </mesh>

        {showInnerLayer && (
          <mesh geometry={innerPaperGeo} position={[0, 0.015, 0]} rotation={[0, 0.4, 0]}>
            <meshStandardMaterial
              color={paperMeta.innerColor}
              roughness={0.86}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>

      {/* 3D Wrapped Ribbon Waist & Sculpted Bow */}
      <group position={[0, BINDING_POINT_Y + 0.01, 0]} scale={[bouquetScale, 1, bouquetScale]}>
        {/* Waist band */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry
            args={[
              0.071,
              wrapping.ribbonStyle === 'thin_cord' ? 0.005 : 0.012,
              10,
              28,
            ]}
          />
          {enablePhysicalSheen ? (
            <meshPhysicalMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              sheen={ribbonMeta.sheen}
              sheenColor="#fff8f2"
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          ) : (
            <meshStandardMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          )}
        </mesh>

        {wrapping.ribbonStyle === 'double_layer' && (
          <mesh position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.072, 0.006, 8, 28]} />
            <meshStandardMaterial color="#f5ebd9" roughness={0.35} />
          </mesh>
        )}

        {/* Sculpted 3D Bow Loops & Flowing Tails at front */}
        <group position={[0, 0, 0.074]}>
          {/* Center knot */}
          <mesh scale={[1.1, 0.9, 0.75]}>
            <sphereGeometry args={[0.016 * Math.min(1.2, ribbonMeta.scale), 10, 10]} />
            <meshStandardMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          </mesh>
          {/* Right loop */}
          <mesh geometry={ribbonLoopGeo}>
            <meshStandardMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          </mesh>
          {/* Left loop (mirrored) */}
          <mesh geometry={ribbonLoopGeo} scale={[-1, 1, 1]}>
            <meshStandardMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          </mesh>
          {/* Grand double upper loops */}
          {(wrapping.ribbonStyle === 'grand_bow' || wrapping.ribbonStyle === 'double_layer') && (
            <>
              <mesh geometry={ribbonLoopGeo} rotation={[0, 0, 0.35]} scale={[0.82, 0.82, 1]}>
                <meshStandardMaterial
                  color={wrapping.ribbonStyle === 'double_layer' ? '#f5ebd9' : ribbonColor}
                  roughness={ribbonMeta.roughness}
                />
              </mesh>
              <mesh geometry={ribbonLoopGeo} rotation={[0, 0, -0.35]} scale={[-0.82, 0.82, 1]}>
                <meshStandardMaterial
                  color={wrapping.ribbonStyle === 'double_layer' ? '#f5ebd9' : ribbonColor}
                  roughness={ribbonMeta.roughness}
                />
              </mesh>
            </>
          )}
          {/* Left & Right draped tails */}
          <mesh geometry={ribbonTailLeftGeo}>
            <meshStandardMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          </mesh>
          <mesh geometry={ribbonTailRightGeo}>
            <meshStandardMaterial
              color={ribbonColor}
              roughness={ribbonMeta.roughness}
              transparent={ribbonMeta.opacity < 1}
              opacity={ribbonMeta.opacity}
            />
          </mesh>
        </group>
      </group>

      {/* Finishing Accents */}
      <FinishingAccents3D accent={wrapping.accent} scale={bouquetScale} />

      {/* Tucked Personal Botanical Message Card */}
      {wrapping.hasCard && cardTex && (
        <group position={[0.12 * bouquetScale, 0.48, 0.16 * bouquetScale]} rotation={[-0.18, 0.32, -0.14]}>
          {/* Wooden flower pick holding card */}
          <mesh position={[0, -0.1, -0.004]}>
            <cylinderGeometry args={[0.0025, 0.0025, 0.2, 6]} />
            <meshStandardMaterial color="#8f6d4a" roughness={0.8} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.155, 0.104, 0.004]} />
            <meshStandardMaterial map={cardTex} roughness={0.78} />
          </mesh>
        </group>
      )}
    </group>
  );
};
