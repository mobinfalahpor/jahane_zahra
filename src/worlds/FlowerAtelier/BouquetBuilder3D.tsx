import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BouquetFlowerInstance, SavedBouquet } from '../../core/types';
import { FLOWER_BY_ID, type FlowerSpeciesId } from './flowerCatalog';
import { createCurvedStemGeometry } from './bouquetLayout';
import {
  getFlowerCenterMaterial,
  getFlowerGeometryBundle,
  getFlowerPetalMaterial,
  getFoliageMaterial,
  getStemMaterial,
} from './flowerGeometry';
import { BouquetWrapping3D } from './BouquetWrapping3D';

const FlowerStemAndHead3D = React.memo(function FlowerStemAndHead3D({
  instance,
  bouquetScale,
  selected,
  enablePhysicalSheen,
  reducedMotion,
  onSelect,
}: {
  instance: BouquetFlowerInstance;
  bouquetScale: number;
  selected: boolean;
  enablePhysicalSheen: boolean;
  reducedMotion: boolean;
  onSelect: (uid: string) => void;
}) {
  const headGroupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const meta = FLOWER_BY_ID[instance.speciesId as FlowerSpeciesId] ?? FLOWER_BY_ID.rose_classic;
  const colorObj =
    meta.colors.find((c) => c.hex.toLowerCase() === instance.colorHex.toLowerCase()) ?? meta.colors[0];

  const bundle = useMemo(
    () => getFlowerGeometryBundle(meta.archetype, instance.colorHex, colorObj?.innerHex ?? instance.colorHex),
    [meta.archetype, instance.colorHex, colorObj]
  );

  const effectiveHeadPos: [number, number, number] = useMemo(
    () => [
      instance.position[0],
      instance.position[1] + instance.heightOffset,
      instance.position[2],
    ],
    [instance.position, instance.heightOffset]
  );

  const stemGeo = useMemo(
    () => createCurvedStemGeometry(effectiveHeadPos, meta.stemThickness),
    [effectiveHeadPos, meta.stemThickness]
  );

  useEffect(() => {
    return () => {
      stemGeo.dispose();
    };
  }, [stemGeo]);

  const petalMat = useMemo(
    () =>
      getFlowerPetalMaterial(
        meta.archetype,
        Boolean(bundle.usesSpeckleMap),
        enablePhysicalSheen,
        selected || hovered
      ),
    [meta.archetype, bundle.usesSpeckleMap, enablePhysicalSheen, selected, hovered]
  );

  const centerMat = useMemo(
    () => getFlowerCenterMaterial(Boolean(bundle.isSunflowerDisc), selected || hovered),
    [bundle.isSunflowerDisc, selected, hovered]
  );

  const foliageMat = useMemo(() => getFoliageMaterial(selected), [selected]);
  const stemMat = useMemo(() => getStemMaterial(), []);

  // Gentle tactile pop-in & smooth damping on position/rotation/scale edits
  const mountScaleRef = useRef(0.15);

  useFrame(({ clock }, delta) => {
    if (!headGroupRef.current) return;
    const g = headGroupRef.current;

    if (reducedMotion) {
      mountScaleRef.current = 1;
      g.position.set(effectiveHeadPos[0], effectiveHeadPos[1], effectiveHeadPos[2]);
      g.rotation.set(instance.rotation[0], instance.rotation[1], instance.rotation[2], 'YXZ');
      g.scale.setScalar(instance.scale * bouquetScale);
      return;
    }

    mountScaleRef.current = THREE.MathUtils.damp(mountScaleRef.current, 1, 10, delta);
    const pulse = selected ? 1 + Math.sin(clock.getElapsedTime() * 4.2) * 0.035 : hovered ? 1.05 : 1;
    const targetS = instance.scale * bouquetScale * mountScaleRef.current * pulse;

    g.position.x = THREE.MathUtils.damp(g.position.x, effectiveHeadPos[0], 11, delta);
    g.position.y = THREE.MathUtils.damp(g.position.y, effectiveHeadPos[1], 11, delta);
    g.position.z = THREE.MathUtils.damp(g.position.z, effectiveHeadPos[2], 11, delta);

    g.rotation.order = 'YXZ';
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, instance.rotation[0], 10, delta);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, instance.rotation[1], 10, delta);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, instance.rotation[2], 10, delta);

    const curS = THREE.MathUtils.damp(g.scale.x, targetS, 12, delta);
    g.scale.setScalar(curS);
  });

  return (
    <group>
      {/* Curved organic stem running down through tied waist */}
      <mesh geometry={stemGeo} material={stemMat} castShadow receiveShadow />

      {/* Leaf pair attached mid-stem above binding */}
      <mesh
        geometry={bundle.leafGeo}
        material={foliageMat}
        position={[effectiveHeadPos[0] * 0.52, (effectiveHeadPos[1] + 0.25) * 0.55, effectiveHeadPos[2] * 0.52]}
        rotation={[0, instance.rotation[1], 0]}
        scale={bouquetScale * 0.85}
        castShadow
      />

      {/* Sculpted flower head */}
      <group
        ref={headGroupRef}
        position={effectiveHeadPos}
        rotation={[instance.rotation[0], instance.rotation[1], instance.rotation[2]]}
        scale={instance.scale * bouquetScale}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'default';
          setHovered(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(instance.uid);
        }}
      >
        <mesh geometry={bundle.petalsGeo} material={petalMat} castShadow receiveShadow />
        {bundle.centerGeo && (
          <mesh geometry={bundle.centerGeo} material={centerMat} castShadow />
        )}
        <mesh geometry={bundle.calyxGeo} material={foliageMat} castShadow />

        {/* Subtle golden halo ring when flower is actively selected */}
        {selected && (
          <mesh position={[0, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[meta.headRadius * 1.12, 0.0055, 8, 28]} />
            <meshBasicMaterial color="#D6B875" transparent opacity={0.88} />
          </mesh>
        )}
      </group>
    </group>
  );
});

export const BouquetBuilder3D: React.FC<{
  bouquet: SavedBouquet;
  selectedFlowerUid: string | null;
  presentationMode: boolean;
  autoSpin: boolean;
  enablePhysicalSheen: boolean;
  reducedMotion: boolean;
  onSelectFlower: (uid: string) => void;
}> = ({
  bouquet,
  selectedFlowerUid,
  presentationMode,
  autoSpin,
  enablePhysicalSheen,
  reducedMotion,
  onSelectFlower,
}) => {
  const bouquetRootRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (!bouquetRootRef.current) return;
    if (!reducedMotion && (autoSpin || presentationMode)) {
      bouquetRootRef.current.rotation.y += delta * (presentationMode ? 0.24 : 0.14);
    }
    if (!reducedMotion) {
      const targetY = presentationMode ? 0.94 + Math.sin(clock.getElapsedTime() * 1.4) * 0.008 : 0.9;
      bouquetRootRef.current.position.y = THREE.MathUtils.damp(bouquetRootRef.current.position.y, targetY, 6, delta);
    } else {
      bouquetRootRef.current.position.y = 0.9;
    }
  });

  return (
    <group ref={bouquetRootRef} position={[0, 0.9, 0]}>
      {bouquet.flowers.map((flower) => (
        <FlowerStemAndHead3D
          key={flower.uid}
          instance={flower}
          bouquetScale={bouquet.bouquetScale}
          selected={selectedFlowerUid === flower.uid}
          enablePhysicalSheen={enablePhysicalSheen}
          reducedMotion={reducedMotion}
          onSelect={onSelectFlower}
        />
      ))}

      <BouquetWrapping3D
        wrapping={bouquet.wrapping}
        bouquetScale={bouquet.bouquetScale}
        enablePhysicalSheen={enablePhysicalSheen}
        isEmpty={bouquet.flowers.length === 0}
      />
    </group>
  );
};
