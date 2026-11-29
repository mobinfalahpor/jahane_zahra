import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_LOCATION_LABELS, type IslandLocationLabelConfig } from '../config/islandLocations';
import type { WorldId, WorldMeta } from '../core/types';

const _worldPos = new THREE.Vector3();
const _proj = new THREE.Vector3();

/**
 * Projects 3D world-space anchor points for all 10 island locations onto
 * corresponding HTML overlay refs without creating nested ReactDOM roots.
 */
export const IslandLabelsProjector: React.FC<{
  worlds: WorldMeta[];
  labelRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  hoveredId: WorldId | null;
  hidden: boolean;
}> = ({ worlds, labelRefs, hoveredId, hidden }) => {
  const anchorRefs = useRef<Record<string, THREE.Group | null>>({});
  const { camera, size } = useThree();

  useFrame(() => {
    for (let i = 0; i < worlds.length; i++) {
      const meta = worlds[i];
      if (meta.id === 'island') continue;
      const anchor = anchorRefs.current[meta.id];
      const el = labelRefs.current[meta.id];
      if (!anchor || !el) continue;

      if (hidden) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      anchor.getWorldPosition(_worldPos);
      _proj.copy(_worldPos).project(camera);

      // Behind camera frustum
      if (_proj.z > 1 || _proj.z < -1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const sx = (_proj.x * 0.5 + 0.5) * size.width;
      const sy = (-_proj.y * 0.5 + 0.5) * size.height;

      const cfg: IslandLocationLabelConfig = ISLAND_LOCATION_LABELS[meta.id];
      const dist = camera.position.distanceTo(_worldPos);
      const minD = cfg.fadeMinDistance ?? 4.5;
      const maxD = cfg.fadeMaxDistance ?? 36;

      let alpha = 1;
      if (dist < minD) {
        alpha = THREE.MathUtils.clamp((dist - (minD - 2.2)) / 2.2, 0.25, 1);
      } else if (dist > maxD - 6) {
        alpha = THREE.MathUtils.clamp((maxD - dist) / 6, 0.18, 1);
      }

      const isHovered = hoveredId === meta.id;
      const baseScale = THREE.MathUtils.clamp(1.06 - (dist - 14) * 0.014, 0.78, 1.06);
      const finalScale = isHovered ? baseScale * 1.06 : baseScale;
      const depthZ = isHovered ? 24 : Math.max(1, Math.round((1 - _proj.z) * 18));

      el.style.opacity = isHovered ? '1' : alpha.toFixed(2);
      el.style.pointerEvents = 'auto';
      el.style.zIndex = String(depthZ);
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${finalScale.toFixed(3)})`;
    }
  });

  return (
    <group>
      {worlds.map((meta) => {
        if (meta.id === 'island') return null;
        const cfg = ISLAND_LOCATION_LABELS[meta.id];
        const [bx, by, bz] = meta.islandPosition;
        const ox = cfg.labelOffset?.[0] ?? 0;
        const oz = cfg.labelOffset?.[1] ?? 0;
        return (
          <group
            key={meta.id}
            ref={(node) => {
              anchorRefs.current[meta.id] = node;
            }}
            position={[bx + ox, by + cfg.labelHeight, bz + oz]}
          />
        );
      })}
    </group>
  );
};

export const IslandLabelsOverlay: React.FC<{
  worlds: WorldMeta[];
  labelRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  hoveredId: WorldId | null;
  onHover: (id: WorldId | null) => void;
  onSelect: (meta: WorldMeta) => void;
}> = ({ worlds, labelRefs, hoveredId, onHover, onSelect }) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {worlds.map((meta) => {
        if (meta.id === 'island') return null;
        const config = ISLAND_LOCATION_LABELS[meta.id];
        const hovered = hoveredId === meta.id;
        return (
          <button
            key={meta.id}
            type="button"
            ref={(el) => {
              labelRefs.current[meta.id] = el;
            }}
            dir="rtl"
            onPointerEnter={() => onHover(meta.id)}
            onPointerLeave={() => onHover(null)}
            onClick={() => onSelect(meta)}
            className={`absolute top-0 left-0 flex flex-col items-center text-center px-2.5 py-1.5 rounded-xl border transition-[border-color,background-color,box-shadow] duration-200 cursor-pointer select-none ${
              hovered
                ? 'bg-[#17172F]/94 border-[#D6B875]/80 shadow-[0_6px_22px_rgba(214,184,117,0.25)]'
                : 'bg-[#17172F]/78 border-[#F1DCCB]/20 shadow-[0_4px_14px_rgba(10,10,24,0.4)] hover:border-[#D6B875]/55'
            }`}
            style={{
              minWidth: '104px',
              maxWidth: '176px',
              opacity: 0,
              willChange: 'transform, opacity',
            }}
          >
            <span className="text-[11px] sm:text-xs font-semibold tracking-tight text-[#F1DCCB] whitespace-nowrap leading-tight">
              {config.title}
            </span>
            <span
              aria-hidden="true"
              className={`my-1 h-px transition-all duration-200 ${
                hovered ? 'w-9 bg-[#D6B875]/80' : 'w-5 bg-[#D6B875]/45'
              }`}
            />
            <span className="text-[9.5px] sm:text-[10px] leading-snug text-[#D9A9C5]/92 font-normal whitespace-nowrap">
              {hovered ? 'برای ورود کلیک کن' : config.subtitle}
            </span>
          </button>
        );
      })}
    </div>
  );
};
