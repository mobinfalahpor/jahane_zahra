import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { getHerringboneFloorTexture, getOakWoodTexture } from './atelierTextures';
import { getFlowerGeometryBundle, getFlowerPetalMaterial, getStemMaterial } from './flowerGeometry';
import type { FlowerArchetype } from './flowerCatalog';

function DisplayFlowerCluster({
  position,
  archetype,
  colorHex,
  innerHex,
  count = 5,
}: {
  position: [number, number, number];
  archetype: FlowerArchetype;
  colorHex: string;
  innerHex: string;
  count?: number;
}) {
  const bundle = useMemo(
    () => getFlowerGeometryBundle(archetype, colorHex, innerHex),
    [archetype, colorHex, innerHex]
  );
  const petalMat = useMemo(
    () => getFlowerPetalMaterial(archetype, false, false, false),
    [archetype]
  );
  const stemMat = useMemo(() => getStemMaterial(), []);

  const offsets = useMemo(() => {
    return Array.from({ length: count }).map((_, i) => {
      const a = (i / count) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.095;
      return {
        x: Math.sin(a) * r,
        z: Math.cos(a) * r,
        y: 0.34 + (i % 2) * 0.04,
        rx: Math.cos(a) * (i === 0 ? 0.05 : 0.28),
        rz: -Math.sin(a) * (i === 0 ? 0.05 : 0.28),
      };
    });
  }, [count]);

  return (
    <group position={position}>
      {/* Galvanized vintage florist bucket */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.1, 0.28, 16]} />
        <meshStandardMaterial color="#8f979e" metalness={0.55} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.01, 6, 18]} />
        <meshStandardMaterial color="#b4bcc2" metalness={0.65} roughness={0.3} />
      </mesh>
      {offsets.map((o, i) => (
        <group key={i}>
          <mesh position={[o.x * 0.45, 0.2, o.z * 0.45]} rotation={[o.rx * 0.5, 0, o.rz * 0.5]} material={stemMat}>
            <cylinderGeometry args={[0.008, 0.009, 0.28, 5]} />
          </mesh>
          <mesh
            geometry={bundle.petalsGeo}
            material={petalMat}
            position={[o.x, o.y, o.z]}
            rotation={[o.rx, i * 1.1, o.rz]}
            scale={0.78}
            castShadow
          />
        </group>
      ))}
    </group>
  );
}

export const AtelierEnvironment3D: React.FC<{
  presentationMode: boolean;
  shadowsEnabled: boolean;
  particleScale: number;
  reducedMotion: boolean;
  enablePhysicalSheen: boolean;
}> = ({
  presentationMode,
  shadowsEnabled,
  particleScale,
  reducedMotion,
  enablePhysicalSheen,
}) => {
  const floorTex = useMemo(() => getHerringboneFloorTexture(), []);
  const oakTex = useMemo(() => getOakWoodTexture(), []);
  const backdropRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!backdropRef.current) return;
    const mat = backdropRef.current.material as THREE.MeshBasicMaterial;
    const targetOpacity = presentationMode ? 0.86 : 0;
    mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 6, delta);
    backdropRef.current.visible = mat.opacity > 0.01;
  });

  useEffect(() => {
    return () => {
      // Textures are marked shared and cached; backdrop cleans up normally
    };
  }, []);

  return (
    <group>
      {/* Herringbone Hardwood Florist Studio Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.72} metalness={0.04} />
      </mesh>

      {/* Woven Cream & Sage Botanical Studio Rug under worktable */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.2]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <meshStandardMaterial color="#d8ccb9" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0.2]} receiveShadow>
        <ringGeometry args={[1.15, 1.38, 36]} />
        <meshStandardMaterial color="#96ad98" roughness={0.95} />
      </mesh>

      {/* Back Cream Plaster Wall & Sage Wainscoting */}
      <group position={[0, 0, -3.5]}>
        <mesh position={[0, 2.3, 0]} receiveShadow>
          <boxGeometry args={[13.6, 4.6, 0.2]} />
          <meshStandardMaterial color="#dfd1be" roughness={0.92} />
        </mesh>
        {/* Sage paneled wainscoting lower dado */}
        <mesh position={[0, 0.68, 0.11]} receiveShadow>
          <boxGeometry args={[13.5, 1.36, 0.05]} />
          <meshStandardMaterial color="#58705f" roughness={0.78} />
        </mesh>
        {/* Molded dado rail */}
        <mesh position={[0, 1.37, 0.13]}>
          <boxGeometry args={[13.5, 0.07, 0.08]} />
          <meshStandardMaterial map={oakTex} color="#7c563d" roughness={0.62} />
        </mesh>

        {/* Two Tall Arched Victorian Glass Windows */}
        {[-2.4, 2.4].map((wx, idx) => (
          <group key={idx} position={[wx, 2.5, 0.12]}>
            {/* Warm golden sky pane */}
            <mesh>
              <planeGeometry args={[1.55, 2.15]} />
              <meshBasicMaterial color="#ffe4bd" />
            </mesh>
            {/* Outer timber frame */}
            <mesh position={[-0.79, 0, 0.02]}>
              <boxGeometry args={[0.08, 2.2, 0.08]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
            <mesh position={[0.79, 0, 0.02]}>
              <boxGeometry args={[0.08, 2.2, 0.08]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
            <mesh position={[0, 1.08, 0.02]}>
              <boxGeometry args={[1.66, 0.09, 0.08]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
            <mesh position={[0, -1.08, 0.02]}>
              <boxGeometry args={[1.66, 0.09, 0.08]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
            {/* Mullion crossbars */}
            <mesh position={[0, 0, 0.02]}>
              <boxGeometry args={[0.04, 2.1, 0.05]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.35, 0.02]}>
              <boxGeometry args={[1.55, 0.04, 0.05]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.35, 0.02]}>
              <boxGeometry args={[1.55, 0.04, 0.05]} />
              <meshStandardMaterial color="#593f2e" roughness={0.68} />
            </mesh>
          </group>
        ))}

        {/* Central Botanical Apothecary Shelf between windows */}
        <group position={[0, 2.1, 0.26]}>
          {[0, 0.55, 1.1].map((sy, idx) => (
            <mesh key={idx} position={[0, sy, 0]} castShadow>
              <boxGeometry args={[2.1, 0.05, 0.34]} />
              <meshStandardMaterial map={oakTex} color="#7d583e" roughness={0.64} />
            </mesh>
          ))}
          {/* Glass Bell-Jar Cloches & Dried Specimen Vases */}
          {[-0.65, 0, 0.65].map((cx, i) => (
            <group key={i} position={[cx, 0.04, 0]}>
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.11, 0.12, 0.04, 14]} />
                <meshStandardMaterial color="#5d412f" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.17, 0]}>
                <cylinderGeometry args={[0.095, 0.095, 0.26, 14]} />
                {enablePhysicalSheen ? (
                  <meshPhysicalMaterial color="#f5fbf7" transparent opacity={0.34} roughness={0.08} clearcoat={1} />
                ) : (
                  <meshStandardMaterial color="#e6f2ec" transparent opacity={0.36} roughness={0.14} />
                )}
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <dodecahedronGeometry args={[0.045, 0]} />
                <meshStandardMaterial color={i === 1 ? '#D6B875' : '#D9A9C5'} roughness={0.5} />
              </mesh>
            </group>
          ))}
          {/* Ceramic Vases on upper shelf */}
          {[-0.5, 0.35].map((vx, i) => (
            <mesh key={i} position={[vx, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.09, 0.26, 12]} />
              <meshStandardMaterial color={i === 0 ? '#a9bfb0' : '#ebd9c8'} roughness={0.45} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Left Wall — Tiered Wooden Flower Display Stand & Flower Buckets */}
      <group position={[-3.3, 0, -1.2]} rotation={[0, 0.38, 0]}>
        {/* Two-tier bench */}
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.07, 0.65]} />
          <meshStandardMaterial map={oakTex} color="#7c573e" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.76, -0.46]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.07, 0.55]} />
          <meshStandardMaterial map={oakTex} color="#7c573e" roughness={0.68} />
        </mesh>
        <DisplayFlowerCluster position={[-0.75, 0.42, 0]} archetype="rose" colorHex="#e69fb6" innerHex="#bf5e81" />
        <DisplayFlowerCluster position={[0.05, 0.42, 0.02]} archetype="tulip" colorHex="#cf3a4a" innerHex="#7d1522" />
        <DisplayFlowerCluster position={[0.82, 0.42, 0]} archetype="daisy" colorHex="#f7f5f0" innerHex="#e6b83c" />
        <DisplayFlowerCluster position={[-0.6, 0.8, -0.46]} archetype="sunflower" colorHex="#ecc039" innerHex="#4f3119" />
        <DisplayFlowerCluster position={[0.25, 0.8, -0.46]} archetype="hydrangea" colorHex="#98bddf" innerHex="#6e94bf" />
        <DisplayFlowerCluster position={[0.92, 0.8, -0.46]} archetype="lavender" colorHex="#8d7cc8" innerHex="#56438e" />
      </group>

      {/* Right Wall — Wrapping Paper Rolls & Ribbon Display Rack */}
      <group position={[3.35, 0, -1.1]} rotation={[0, -0.42, 0]}>
        {/* Wooden vertical stand */}
        <mesh position={[-0.85, 1.05, 0]} castShadow>
          <boxGeometry args={[0.08, 2.1, 0.45]} />
          <meshStandardMaterial map={oakTex} color="#6b4a33" roughness={0.7} />
        </mesh>
        <mesh position={[0.85, 1.05, 0]} castShadow>
          <boxGeometry args={[0.08, 2.1, 0.45]} />
          <meshStandardMaterial map={oakTex} color="#6b4a33" roughness={0.7} />
        </mesh>
        {/* Paper Roll Cylinders */}
        {[
          { y: 1.72, color: '#efe4d2' },
          { y: 1.42, color: '#ecc6d3' },
          { y: 1.12, color: '#b8946e' },
          { y: 0.82, color: '#a7bea9' },
        ].map((roll, idx) => (
          <group key={idx} position={[0, roll.y, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 1.56, 14]} />
              <meshStandardMaterial color={roll.color} roughness={0.85} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, 1.72, 8]} />
              <meshStandardMaterial color="#b69354" metalness={0.5} roughness={0.4} />
            </mesh>
          </group>
        ))}
        {/* Satin Ribbon Spools on bottom shelf */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[1.64, 0.06, 0.42]} />
          <meshStandardMaterial map={oakTex} color="#7c573e" roughness={0.68} />
        </mesh>
        {['#d6b875', '#d48aa5', '#862337', '#89a38e', '#8b7fb8'].map((rc, i) => (
          <mesh key={i} position={[-0.55 + i * 0.27, 0.52, 0.04]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.12, 14]} />
            <meshStandardMaterial color={rc} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Hanging Overhead Timber Beams & Brass Lanterns */}
      <group position={[0, 3.65, -0.5]}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[10, 0.18, 0.22]} />
          <meshStandardMaterial color="#573d2c" roughness={0.78} />
        </mesh>
        {[-1.55, 1.55].map((lx, idx) => (
          <group key={idx} position={[lx, -0.35, 0]}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
              <meshStandardMaterial color="#3c342e" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.16, 0.12, 0.24, 6]} />
              <meshStandardMaterial color="#b9904c" metalness={0.72} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.05, 0]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial color="#fff0c8" emissive="#ffc76a" emissiveIntensity={1.6} />
            </mesh>
          </group>
        ))}
      </group>

      {/* CENTRAL HERO FLORIST WORKTABLE */}
      <group position={[0, 0, 0]}>
        {/* Solid Butcher-Block Oak Tabletop (top at y = 0.88) */}
        <mesh position={[0, 0.84, 0]} castShadow={shadowsEnabled} receiveShadow>
          <boxGeometry args={[2.6, 0.08, 1.38]} />
          <meshStandardMaterial map={oakTex} color="#8a6347" roughness={0.58} />
        </mesh>
        {/* Subtle brass inlay trim */}
        <mesh position={[0, 0.84, 0.695]}>
          <boxGeometry args={[2.6, 0.02, 0.012]} />
          <meshStandardMaterial color="#c9a55d" metalness={0.72} roughness={0.3} />
        </mesh>
        {/* Four sturdy turned legs */}
        {[
          [-1.12, -0.54],
          [1.12, -0.54],
          [-1.12, 0.54],
          [1.12, 0.54],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.4, lz]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[0.055, 0.042, 0.8, 10]} />
            <meshStandardMaterial color="#5d412e" roughness={0.72} />
          </mesh>
        ))}
        {/* Lower slatted shelf */}
        <mesh position={[0, 0.22, 0]} receiveShadow>
          <boxGeometry args={[2.25, 0.04, 1.08]} />
          <meshStandardMaterial color="#694a36" roughness={0.75} />
        </mesh>

        {/* Wooden Florist Turntable Disc supporting the active Bouquet (top at y = 0.905) */}
        <mesh position={[0, 0.892, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.32, 0.34, 0.025, 28]} />
          <meshStandardMaterial color="#6e4b34" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.892, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.33, 0.008, 8, 32]} />
          <meshStandardMaterial color="#d6b875" metalness={0.75} roughness={0.28} />
        </mesh>

        {/* Storytelling Florist Table Props: Copper Watering Can, Twine Spool, Shears, Ceramic Pitcher */}
        {/* Copper watering can on left */}
        <group position={[-0.95, 0.88, -0.25]} rotation={[0, 0.55, 0]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 0.22, 16]} />
            <meshStandardMaterial color="#c47c52" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0.14, 0.14, 0]} rotation={[0, 0, -0.85]}>
            <cylinderGeometry args={[0.012, 0.022, 0.22, 8]} />
            <meshStandardMaterial color="#c47c52" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[-0.1, 0.13, 0]} rotation={[0, 0, 0.2]}>
            <torusGeometry args={[0.07, 0.01, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#c47c52" metalness={0.75} roughness={0.28} />
          </mesh>
        </group>

        {/* Jute twine spool & brass shears on right */}
        <group position={[0.92, 0.88, 0.22]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.11, 14]} />
            <meshStandardMaterial color="#b8986d" roughness={0.95} />
          </mesh>
          <mesh position={[0.14, 0.012, -0.15]} rotation={[Math.PI / 2, 0, 0.45]}>
            <capsuleGeometry args={[0.008, 0.14, 3, 6]} />
            <meshStandardMaterial color="#8f959c" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>

        {/* Ceramic pitcher with stray sprigs on back-right */}
        <mesh position={[0.98, 1.0, -0.35]} castShadow>
          <cylinderGeometry args={[0.065, 0.095, 0.24, 14]} />
          <meshStandardMaterial color="#f1e5d6" roughness={0.42} />
        </mesh>
      </group>

      {/* Soft Warm Pollen & Atelier Dust Motes */}
      <Sparkles
        count={Math.max(12, Math.round(45 * particleScale))}
        scale={[6.5, 3.2, 5.5]}
        position={[0, 1.9, 0]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.2}
        color="#f5d999"
      />

      {/* Soft Studio Portrait Backdrop during Final Presentation Mode */}
      <mesh ref={backdropRef} position={[0, 1.6, -0.95]} visible={false}>
        <sphereGeometry args={[6.8, 24, 16]} />
        <meshBasicMaterial color="#171426" transparent opacity={0} side={THREE.BackSide} depthWrite={false} />
      </mesh>
    </group>
  );
};
