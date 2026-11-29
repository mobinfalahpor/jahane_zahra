import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  Flower2,
  FolderHeart,
  Layers,
  Minus,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Sparkles as SparklesIcon,
  Sprout,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { SceneCanvas } from '../../components/SceneCanvas';
import { useUniverseStore } from '../../core/store';
import { getGraphicsProfile } from '../../core/graphicsProfile';
import { formatPersianDate, toPersianDigits } from '../../core/persianUtils';
import { PLANT_SPECIES_INFO } from '../../core/plantCatalog';
import { audioEngine } from '../../systems/audioEngine';
import type { BouquetFlowerInstance, SavedBouquet } from '../../core/types';
import {
  BOUQUET_STYLE_PRESETS,
  FINISHING_ACCENTS,
  FLOWER_BY_ID,
  FLOWER_CATEGORIES,
  FLOWER_CATALOG,
  GREENERY_OPTIONS,
  RIBBON_COLORS,
  RIBBON_STYLES,
  WRAPPING_PAPERS,
  type BouquetStyleId,
  type FinishingAccentId,
  type FlowerCategoryId,
  type FlowerSpeciesId,
  type FlowerSpeciesMeta,
  type GreeneryStyleId,
  type RibbonStyleId,
  type WrappingPaperId,
} from './flowerCatalog';
import { computeBouquetArrangement } from './bouquetLayout';
import {
  disposeThumbnailStudio,
  getCachedFlowerThumbnail,
  requestFlowerThumbnail,
} from './flowerThumbnailer';
import { BouquetBuilder3D } from './BouquetBuilder3D';
import { AtelierEnvironment3D } from './AtelierEnvironment3D';

type AtelierTab = 'flowers' | 'layout' | 'wrapping' | 'saved';

const _camPosGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function AtelierCameraRig({
  presentationMode,
  controlsRef,
  reducedMotion,
}: {
  presentationMode: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const isTransitioningRef = useRef(false);
  const lastModeRef = useRef(presentationMode);

  useEffect(() => {
    if (lastModeRef.current !== presentationMode) {
      lastModeRef.current = presentationMode;
      isTransitioningRef.current = true;
    }
  }, [presentationMode]);

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      isTransitioningRef.current = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, [controlsRef]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current || !controlsRef.current) return;
    if (presentationMode) {
      _camPosGoal.set(0, 1.5, 1.34);
      _targetGoal.set(0, 1.25, 0);
    } else {
      _camPosGoal.set(0.26, 1.76, 2.02);
      _targetGoal.set(0, 1.12, 0);
    }

    if (reducedMotion) {
      camera.position.copy(_camPosGoal);
      controlsRef.current.target.copy(_targetGoal);
      controlsRef.current.update();
      isTransitioningRef.current = false;
      return;
    }

    const alpha = 1 - Math.exp(-delta * 5.2);
    camera.position.lerp(_camPosGoal, alpha);
    controlsRef.current.target.lerp(_targetGoal, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(_camPosGoal) < 0.015 &&
      controlsRef.current.target.distanceTo(_targetGoal) < 0.015
    ) {
      isTransitioningRef.current = false;
    }
  });

  return null;
}

const FlowerThumbnailImage: React.FC<{
  species: FlowerSpeciesMeta;
  colorHex: string;
}> = ({ species, colorHex }) => {
  const [src, setSrc] = useState<string | null>(() =>
    getCachedFlowerThumbnail(species.id, colorHex)
  );

  useEffect(() => {
    const hit = getCachedFlowerThumbnail(species.id, colorHex);
    if (hit) {
      setSrc(hit);
      return;
    }
    return requestFlowerThumbnail(species.id, colorHex, (url) => {
      if (url) setSrc(url);
    });
  }, [species.id, colorHex]);

  if (src) {
    return (
      <img
        src={src}
        alt={species.nameFa}
        className="w-12 h-12 object-contain mx-auto pointer-events-none select-none"
      />
    );
  }

  return (
    <div
      className="w-10 h-10 rounded-full mx-auto border border-white/20 flex items-center justify-center"
      style={{ backgroundColor: colorHex }}
    >
      <Flower2 className="w-5 h-5 text-[#17172F]/80" />
    </div>
  );
};

export const FlowerAtelierWorld: React.FC = () => {
  const atelier = useUniverseStore((s) => s.atelier);
  const greenhouseSlots = useUniverseStore((s) => s.greenhouse.slots);
  const quality = useUniverseStore((s) => s.environment.quality);
  const reducedMotion = useUniverseStore((s) => s.environment.reducedMotion);

  const setActiveBouquetDraft = useUniverseStore((s) => s.setActiveBouquetDraft);
  const saveAtelierBouquet = useUniverseStore((s) => s.saveAtelierBouquet);
  const loadSavedBouquetIntoDraft = useUniverseStore((s) => s.loadSavedBouquetIntoDraft);
  const deleteSavedBouquet = useUniverseStore((s) => s.deleteSavedBouquet);
  const harvestGreenhouseBloomForAtelier = useUniverseStore(
    (s) => s.harvestGreenhouseBloomForAtelier
  );
  const consumeHarvestedGreenhouseBloom = useUniverseStore(
    (s) => s.consumeHarvestedGreenhouseBloom
  );
  const refundHarvestedGreenhouseBloom = useUniverseStore(
    (s) => s.refundHarvestedGreenhouseBloom
  );

  const profile = useMemo(
    () => getGraphicsProfile(quality, reducedMotion),
    [quality, reducedMotion]
  );

  const draft = atelier?.activeDraft;
  const savedBouquets = atelier?.savedBouquets ?? [];
  const harvestedStock = atelier?.harvestedGreenhouse ?? {};

  const [activeTab, setActiveTab] = useState<AtelierTab>('flowers');
  const [categoryFilter, setCategoryFilter] = useState<FlowerCategoryId>('all');
  const [inspectedSpeciesId, setInspectedSpeciesId] = useState<FlowerSpeciesId>('rose_pink');
  const [selectedColorBySpecies, setSelectedColorBySpecies] = useState<Record<string, string>>({});
  const [selectedFlowerUid, setSelectedFlowerUid] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [presentationMode, setPresentationMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveNameInput, setSaveNameInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      disposeThumbnailStudio();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const inspectedSpecies = FLOWER_BY_ID[inspectedSpeciesId] ?? FLOWER_CATALOG[0];
  const inspectedColorHex =
    selectedColorBySpecies[inspectedSpecies.id] ?? inspectedSpecies.defaultColor;

  const filteredFlowers = useMemo(() => {
    if (categoryFilter === 'all') {
      return FLOWER_CATALOG.filter((f) => f.category !== 'greenhouse');
    }
    return FLOWER_CATALOG.filter((f) => f.category === categoryFilter);
  }, [categoryFilter]);

  const bloomedGreenhouseSlots = useMemo(
    () => greenhouseSlots.filter((sl) => sl.species && sl.growthProgress >= 82),
    [greenhouseSlots]
  );

  const selectedFlower = useMemo(
    () => draft?.flowers.find((f) => f.uid === selectedFlowerUid) ?? null,
    [draft, selectedFlowerUid]
  );

  const updateDraft = useCallback(
    (updater: (cur: SavedBouquet) => SavedBouquet, immediate = false) => {
      if (!draft) return;
      const next = updater(draft);
      setActiveBouquetDraft(next, immediate);
    },
    [draft, setActiveBouquetDraft]
  );

  const handleAddFlower = useCallback(
    (species: FlowerSpeciesMeta, colorHex?: string) => {
      if (!draft) return;
      if (draft.flowers.length >= 28) {
        showToast('حداکثر ۲۸ شاخه در یک دسته گل جا می‌گیرد');
        return;
      }

      let source: 'catalog' | 'greenhouse' = 'catalog';
      if (species.greenhouseSpecies) {
        const consumed = consumeHarvestedGreenhouseBloom(species.greenhouseSpecies);
        if (!consumed) {
          showToast('ابتدا یک شکوفه آماده از گلخانه برداشت کنید');
          return;
        }
        source = 'greenhouse';
      }

      const chosenColor =
        colorHex ?? selectedColorBySpecies[species.id] ?? species.defaultColor;
      const uid = `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newFlower: BouquetFlowerInstance = {
        uid,
        speciesId: species.id,
        colorHex: chosenColor,
        position: [0, 0.58, 0],
        rotation: [0, 0, 0],
        heightOffset: 0,
        scale: 1,
        source,
      };

      const nextList = computeBouquetArrangement(
        [...draft.flowers, newFlower],
        draft.style,
        draft.density,
        draft.bouquetScale
      );

      setActiveBouquetDraft({ ...draft, flowers: nextList }, true);
      setSelectedFlowerUid(uid);
      audioEngine.playSfx('sparkle');
    },
    [
      draft,
      selectedColorBySpecies,
      consumeHarvestedGreenhouseBloom,
      setActiveBouquetDraft,
      showToast,
    ]
  );

  const handleRemoveFlower = useCallback(
    (uid: string) => {
      if (!draft) return;
      const target = draft.flowers.find((f) => f.uid === uid);
      if (target?.source === 'greenhouse') {
        const meta = FLOWER_BY_ID[target.speciesId as FlowerSpeciesId];
        if (meta?.greenhouseSpecies) {
          refundHarvestedGreenhouseBloom(meta.greenhouseSpecies);
        }
      }
      const remaining = draft.flowers.filter((f) => f.uid !== uid);
      const arranged = computeBouquetArrangement(
        remaining,
        draft.style,
        draft.density,
        draft.bouquetScale
      );
      setActiveBouquetDraft({ ...draft, flowers: arranged }, true);
      if (selectedFlowerUid === uid) {
        setSelectedFlowerUid(null);
      }
      audioEngine.playSfx('click');
    },
    [
      draft,
      selectedFlowerUid,
      refundHarvestedGreenhouseBloom,
      setActiveBouquetDraft,
    ]
  );

  const handleChangeStyle = useCallback(
    (style: BouquetStyleId) => {
      const preset = BOUQUET_STYLE_PRESETS.find((p) => p.id === style);
      updateDraft((cur) => {
        const density = preset?.defaultDensity ?? cur.density;
        const bouquetScale = preset?.defaultScale ?? cur.bouquetScale;
        return {
          ...cur,
          style,
          density,
          bouquetScale,
          flowers: computeBouquetArrangement(cur.flowers, style, density, bouquetScale),
        };
      }, true);
      audioEngine.playSfx('click');
    },
    [updateDraft]
  );

  const handleAutoArrange = useCallback(() => {
    updateDraft((cur) => ({
      ...cur,
      flowers: computeBouquetArrangement(cur.flowers, cur.style, cur.density, cur.bouquetScale),
    }), true);
    audioEngine.playSfx('sparkle');
    showToast('چیدمان دسته گل به شکل متوازن مرتب شد');
  }, [updateDraft, showToast]);

  const handleStartFreshBouquet = useCallback(() => {
    if (!draft) return;
    // Refund any unsaved greenhouse flowers currently in draft if it wasn't saved
    const fresh: SavedBouquet = {
      id: 'bouquet-draft-new',
      name: 'دسته گل تازه',
      style: 'classic_round',
      density: 1.0,
      bouquetScale: 1.0,
      flowers: [],
      wrapping: {
        paperStyle: 'matte_cream',
        ribbonStyle: 'satin',
        ribbonColor: '#d6b875',
        greenery: 'eucalyptus',
        accent: 'none',
        hasCard: false,
        cardText: 'تقدیم با عشق به تو',
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setActiveBouquetDraft(fresh, true);
    setSelectedFlowerUid(null);
    setPresentationMode(false);
    setActiveTab('flowers');
    audioEngine.playSfx('click');
  }, [draft, setActiveBouquetDraft]);

  const handleOpenSaveDialog = useCallback(() => {
    if (!draft || draft.flowers.length === 0) {
      showToast('ابتدا چند شاخه گل به دسته گل اضافه کنید');
      return;
    }
    setSaveNameInput(
      draft.name && draft.name !== 'دسته گل تازه'
        ? draft.name
        : 'دسته گل دست‌ساز مبین و زهرا'
    );
    setSaveDialogOpen(true);
  }, [draft, showToast]);

  const handleConfirmSave = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const saved = saveAtelierBouquet(saveNameInput);
      setSaveDialogOpen(false);
      audioEngine.playSfx('portal');
      showToast(`«${saved.name}» در گالری ذخیره شد`);
    },
    [saveAtelierBouquet, saveNameInput, showToast]
  );

  const patchSelectedFlower = useCallback(
    (patchFn: (f: BouquetFlowerInstance) => BouquetFlowerInstance) => {
      if (!selectedFlowerUid) return;
      updateDraft(
        (cur) => ({
          ...cur,
          flowers: cur.flowers.map((f) => (f.uid === selectedFlowerUid ? patchFn(f) : f)),
        }),
        true
      );
    },
    [selectedFlowerUid, updateDraft]
  );

  if (!draft) return null;

  const selectedMeta = selectedFlower
    ? FLOWER_BY_ID[selectedFlower.speciesId as FlowerSpeciesId]
    : null;

  const inspectedCountInDraft = draft.flowers.filter(
    (f) => f.speciesId === inspectedSpecies.id
  ).length;

  return (
    <div className="relative w-full h-full">
      <SceneCanvas
        cameraPosition={[0.26, 1.76, 2.02]}
        fov={42}
        bgColor={presentationMode ? '#141222' : '#2a2334'}
        fogNear={5}
        fogFar={19}
      >
        {/* Studio 3-Point Warm European Florist Lighting */}
        <ambientLight intensity={presentationMode ? 0.24 : 0.3} color="#f5e7dc" />
        <hemisphereLight
          args={['#ffe9d8', '#3c2e47', presentationMode ? 0.5 : 0.56]}
        />
        <directionalLight
          position={[2.4, 4.2, 2.5]}
          intensity={presentationMode ? 1.34 : 1.16}
          color="#fff1dd"
          castShadow={profile.shadowsEnabled}
          shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
          shadow-camera-left={-2.5}
          shadow-camera-right={2.5}
          shadow-camera-top={2.5}
          shadow-camera-bottom={-2.5}
          shadow-bias={-0.0004}
        />
        {/* Soft Rose Fill Light */}
        <directionalLight position={[-2.2, 2.2, 1.6]} intensity={0.32} color="#f3c6da" />
        {/* Warm Rim Backlight separating petals from studio backdrop */}
        <pointLight
          position={[0.2, 2.2, -1.6]}
          intensity={presentationMode ? 1.85 : 0.92}
          distance={6}
          color="#ffdca6"
        />

        <AtelierEnvironment3D
          presentationMode={presentationMode}
          shadowsEnabled={profile.shadowsEnabled}
          particleScale={profile.particleScale}
          reducedMotion={profile.systemReducedMotion}
          enablePhysicalSheen={profile.enablePhysicalSheen}
        />

        <BouquetBuilder3D
          bouquet={draft}
          selectedFlowerUid={presentationMode ? null : selectedFlowerUid}
          presentationMode={presentationMode}
          autoSpin={autoSpin}
          enablePhysicalSheen={profile.enablePhysicalSheen}
          reducedMotion={profile.systemReducedMotion}
          onSelectFlower={(uid) => {
            if (presentationMode) return;
            audioEngine.playSfx('click');
            setSelectedFlowerUid((prev) => (prev === uid ? null : uid));
          }}
        />

        <AtelierCameraRig
          presentationMode={presentationMode}
          controlsRef={controlsRef}
          reducedMotion={profile.systemReducedMotion}
        />

        <OrbitControls
          ref={controlsRef}
          enableDamping={!profile.isSoftwareGl}
          dampingFactor={0.06}
          minDistance={0.68}
          maxDistance={3.9}
          minPolarAngle={0.2}
          maxPolarAngle={Math.PI * 0.56}
          target={[0, 1.12, 0]}
          autoRotate={presentationMode && !profile.systemReducedMotion && !profile.isSoftwareGl}
          autoRotateSpeed={0.85}
        />
      </SceneCanvas>

      {/* Top Studio Action Bar (sits cleanly below global WorldHUD) */}
      <div className="fixed top-16 sm:top-[4.4rem] inset-x-3 sm:inset-x-5 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto flex-wrap">
          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx('portal');
              setPresentationMode((v) => !v);
              if (!presentationMode) {
                setSelectedFlowerUid(null);
              }
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              presentationMode
                ? 'bg-[#D6B875] text-[#17172F] border-[#D6B875]'
                : 'bg-[#17172F]/90 text-[#F1DCCB] border-[#D6B875]/45 hover:border-[#D6B875]'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>{presentationMode ? 'بازگشت به میز کار' : 'نمای نهایی دسته گل'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenSaveDialog}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#17172F]/90 border border-[#D9A9C5]/45 text-[#F1DCCB] text-xs font-medium hover:border-[#D9A9C5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookmarkCheck className="w-4 h-4 text-[#D9A9C5]" />
            <span>ذخیره دسته گل</span>
          </button>
        </div>

        <div className="pointer-events-auto text-xs text-[#F1DCCB]/90 bg-[#17172F]/85 border border-[#7771A8]/35 px-3 py-1.5 rounded-xl hidden sm:flex items-center gap-2">
          <span>{draft.name}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#D6B875]">
            {toPersianDigits(draft.flowers.length)} شاخه
          </span>
        </div>
      </div>

      {/* Transient Feedback Toast */}
      {toastMsg && (
        <div className="fixed top-28 inset-x-0 z-40 flex justify-center pointer-events-none px-4">
          <div className="px-4 py-2 rounded-xl bg-[#17172F]/95 border border-[#D6B875]/65 text-xs sm:text-sm text-[#F1DCCB] shadow-xl">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Presentation Mode Overlay Card (Compact & Non-Intrusive) */}
      {presentationMode && (
        <div className="fixed bottom-4 inset-x-0 z-20 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-xl rounded-2xl bg-[#17172F]/92 border border-[#D6B875]/45 px-4 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm sm:text-base font-bold text-[#F1DCCB]">{draft.name}</div>
              <div className="text-xs text-[#D9A9C5] mt-0.5 flex items-center gap-1.5">
                <span>
                  {BOUQUET_STYLE_PRESETS.find((p) => p.id === draft.style)?.title}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {toPersianDigits(draft.flowers.length)} شاخه
                </span>
                <span aria-hidden="true">·</span>
                <span>با لمس یا کشیدن، دسته گل را بچرخانید</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenSaveDialog}
                className="px-3.5 py-2 rounded-xl bg-[#D6B875] text-[#17172F] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ذخیره در گالری
              </button>
              <button
                type="button"
                onClick={() => {
                  setPresentationMode(false);
                  setDockOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#252447] border border-[#7771A8]/45 text-[#F1DCCB] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                ادامه ویرایش
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Individual Flower Tuning Micro-Panel */}
      {!presentationMode && selectedFlower && selectedMeta && (
        <div className="fixed top-28 right-3 sm:right-5 z-20 w-[calc(100%-1.5rem)] max-w-[270px] rounded-2xl bg-[#17172F]/94 border border-[#D6B875]/55 p-3.5 shadow-2xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: selectedFlower.colorHex }}
              />
              <span className="text-xs sm:text-sm font-bold text-[#F1DCCB] truncate">
                {selectedMeta.nameFa}
              </span>
              {selectedFlower.source === 'greenhouse' && (
                <span className="text-[10px] text-[#A6BBAA] shrink-0">· گلخانه</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleRemoveFlower(selectedFlower.uid)}
                aria-label="حذف شاخه"
                className="p-1.5 rounded-lg bg-[#2e2038] text-[#D9A9C5] hover:text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedFlowerUid(null)}
                aria-label="بستن"
                className="p-1.5 rounded-lg bg-[#232346] text-[#F1DCCB] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 text-[11px] text-[#F1DCCB]">
            <label className="block">
              <div className="flex justify-between mb-0.5 text-[#D9A9C5]">
                <span>ارتفاع شاخه</span>
                <span className="tabular-nums">
                  {toPersianDigits(Math.round(selectedFlower.heightOffset * 100))}
                </span>
              </div>
              <input
                type="range"
                min={-0.16}
                max={0.22}
                step={0.01}
                value={selectedFlower.heightOffset}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  patchSelectedFlower((f) => ({ ...f, heightOffset: val }));
                }}
                className="w-full accent-[#D6B875]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between mb-0.5 text-[#D9A9C5]">
                <span>زاویه خمیدگی</span>
                <span className="tabular-nums">
                  {toPersianDigits(Math.round((selectedFlower.rotation[0] * 180) / Math.PI))}°
                </span>
              </div>
              <input
                type="range"
                min={-0.95}
                max={0.95}
                step={0.04}
                value={selectedFlower.rotation[0]}
                onChange={(e) => {
                  const rx = parseFloat(e.target.value);
                  patchSelectedFlower((f) => ({
                    ...f,
                    rotation: [rx, f.rotation[1], f.rotation[2]],
                  }));
                }}
                className="w-full accent-[#D6B875]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between mb-0.5 text-[#D9A9C5]">
                <span>چرخش گل</span>
                <span className="tabular-nums">
                  {toPersianDigits(Math.round((selectedFlower.rotation[1] * 180) / Math.PI))}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.PI * 2}
                step={0.12}
                value={selectedFlower.rotation[1]}
                onChange={(e) => {
                  const ry = parseFloat(e.target.value);
                  patchSelectedFlower((f) => ({
                    ...f,
                    rotation: [f.rotation[0], ry, f.rotation[2]],
                  }));
                }}
                className="w-full accent-[#D6B875]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[#D9A9C5] block mb-0.5">موقعیت چپ/راست</span>
                <input
                  type="range"
                  min={-0.38}
                  max={0.38}
                  step={0.015}
                  value={selectedFlower.position[0]}
                  onChange={(e) => {
                    const px = parseFloat(e.target.value);
                    patchSelectedFlower((f) => ({
                      ...f,
                      position: [px, f.position[1], f.position[2]],
                    }));
                  }}
                  className="w-full accent-[#D9A9C5]"
                />
              </label>
              <label className="block">
                <span className="text-[#D9A9C5] block mb-0.5">موقعیت جلو/عقب</span>
                <input
                  type="range"
                  min={-0.38}
                  max={0.38}
                  step={0.015}
                  value={selectedFlower.position[2]}
                  onChange={(e) => {
                    const pz = parseFloat(e.target.value);
                    patchSelectedFlower((f) => ({
                      ...f,
                      position: [f.position[0], f.position[1], pz],
                    }));
                  }}
                  className="w-full accent-[#D9A9C5]"
                />
              </label>
            </div>

            <label className="block">
              <div className="flex justify-between mb-0.5 text-[#D9A9C5]">
                <span>اندازه گل</span>
                <span className="tabular-nums">
                  {toPersianDigits(Math.round(selectedFlower.scale * 100))}٪
                </span>
              </div>
              <input
                type="range"
                min={0.72}
                max={1.38}
                step={0.04}
                value={selectedFlower.scale}
                onChange={(e) => {
                  const sc = parseFloat(e.target.value);
                  patchSelectedFlower((f) => ({ ...f, scale: sc }));
                }}
                className="w-full accent-[#D6B875]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Studio Dock (Workbench Controls) */}
      {!presentationMode && (
        <div className="fixed bottom-2.5 inset-x-0 z-20 flex flex-col items-center px-2.5 sm:px-4 pointer-events-none">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="pointer-events-auto mb-1 px-3.5 py-1 rounded-t-xl bg-[#17172F]/92 border border-b-0 border-[#D6B875]/45 text-[11px] text-[#F1DCCB] flex items-center gap-1.5 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'جمع کردن میز گل‌آرایی' : 'باز کردن میز گل‌آرایی'}</span>
          </button>

          {dockOpen && (
            <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-[#17172F]/94 border border-[#7771A8]/45 p-3 shadow-2xl space-y-2.5">
              {/* Studio Section Tabs + Quick Stats */}
              <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#7771A8]/25 pb-2">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      ['flowers', 'گل‌ها', Flower2],
                      ['layout', 'چیدمان و سبک', SlidersHorizontal],
                      ['wrapping', 'بسته‌بندی و روبان', Layers],
                      ['saved', 'گالری دسته‌گل‌ها', FolderHeart],
                    ] as const
                  ).map(([tabId, label, Icon]) => (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => setActiveTab(tabId)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        activeTab === tabId
                          ? 'bg-[#D6B875] text-[#17172F] font-bold'
                          : 'bg-[#212142] text-[#F1DCCB] hover:bg-[#2a2a52]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[#D9A9C5]">
                  <span className="tabular-nums">{toPersianDigits(draft.flowers.length)} شاخه</span>
                  <span aria-hidden="true">·</span>
                  <span>روی هر گل در تصویر بزنید تا تنظیم شود</span>
                </div>
              </div>

              {/* TAB 1: FLOWER SELECTION & GREENHOUSE */}
              {activeTab === 'flowers' && (
                <div className="space-y-2.5">
                  {/* Category Chips + Inspected Flower Quick Inspector */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {FLOWER_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap shrink-0 cursor-pointer ${
                          categoryFilter === cat.id
                            ? 'bg-[#7771A8] text-[#F1DCCB] font-semibold'
                            : 'bg-[#202042] text-[#D9A9C5] hover:text-[#F1DCCB]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Greenhouse Ready-to-Harvest Banner when viewing Greenhouse tab */}
                  {categoryFilter === 'greenhouse' && (
                    <div className="rounded-xl bg-[#1e2d2c]/90 border border-[#A6BBAA]/40 p-2.5 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#A6BBAA]">
                          <Sprout className="w-4 h-4" />
                          <span>شکوفه‌های پرورش‌یافته در گلخانه شما</span>
                        </div>
                        <span className="text-[11px] text-[#F1DCCB]/80">
                          گل‌های کامل‌رشد گلخانه قابل برداشت و استفاده در دسته‌گل هستند
                        </span>
                      </div>

                      {bloomedGreenhouseSlots.length > 0 ? (
                        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                          {bloomedGreenhouseSlots.map((sl) => {
                            const sp = sl.species!;
                            const pInfo = PLANT_SPECIES_INFO[sp];
                            return (
                              <button
                                key={sl.slotIndex}
                                type="button"
                                onClick={() => {
                                  const harvested = harvestGreenhouseBloomForAtelier(sl.slotIndex);
                                  if (harvested) {
                                    audioEngine.playSfx('sparkle');
                                    showToast(`یک شاخه ${pInfo.label} از گلخانه برداشت شد`);
                                  }
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2b423f] hover:bg-[#34504c] border border-[#A6BBAA]/45 text-xs text-[#F1DCCB] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: pInfo.color }}
                                />
                                <span>
                                  برداشت {pInfo.label} (گلدان {toPersianDigits(sl.slotIndex + 1)})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#D9A9C5]/85">
                          در حال حاضر گلدان آماده برداشت (رشد بالای ۸۲٪) در گلخانه نیست؛ می‌توانید از گلدان‌های ذخیره‌شده یا رشد دادن گل‌های گلخانه استفاده کنید.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Focused Flower Color & Add Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#202042]/90 border border-[#7771A8]/30 px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#F1DCCB] flex items-center gap-2">
                        <span>{inspectedSpecies.nameFa}</span>
                        <span className="text-[11px] font-normal text-[#D9A9C5]">
                          {inspectedSpecies.botanicalNote}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-[11px] text-[#D6B875]">رنگ:</span>
                        {inspectedSpecies.colors.map((col) => (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() =>
                              setSelectedColorBySpecies((prev) => ({
                                ...prev,
                                [inspectedSpecies.id]: col.hex,
                              }))
                            }
                            title={col.label}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                              inspectedColorHex === col.hex
                                ? 'border-[#D6B875] scale-110'
                                : 'border-white/25'
                            }`}
                            style={{ backgroundColor: col.hex }}
                          />
                        ))}
                        <span className="text-[11px] text-[#F1DCCB]/80 mr-1">
                          {
                            inspectedSpecies.colors.find((c) => c.hex === inspectedColorHex)
                              ?.label
                          }
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {inspectedSpecies.greenhouseSpecies && (
                        <span className="text-[11px] text-[#A6BBAA] tabular-nums">
                          موجودی برداشت: {toPersianDigits(harvestedStock[inspectedSpecies.greenhouseSpecies] ?? 0)}
                        </span>
                      )}

                      {inspectedCountInDraft > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const lastMatch = [...draft.flowers]
                              .reverse()
                              .find((f) => f.speciesId === inspectedSpecies.id);
                            if (lastMatch) handleRemoveFlower(lastMatch.uid);
                          }}
                          className="p-2 rounded-xl bg-[#2d223c] text-[#D9A9C5] hover:text-white cursor-pointer"
                          title="کم کردن یک شاخه"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleAddFlower(inspectedSpecies, inspectedColorHex)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#D6B875] to-[#D9A9C5] text-[#17172F] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>
                          افزودن به دسته گل
                          {inspectedCountInDraft > 0
                            ? ` (${toPersianDigits(inspectedCountInDraft)})`
                            : ''}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* 3D Thumbnail Grid Strip */}
                  <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                    {filteredFlowers.map((sp) => {
                      const activeHex = selectedColorBySpecies[sp.id] ?? sp.defaultColor;
                      const isInspected = inspectedSpecies.id === sp.id;
                      const countInBouquet = draft.flowers.filter(
                        (f) => f.speciesId === sp.id
                      ).length;
                      const ghCount = sp.greenhouseSpecies
                        ? harvestedStock[sp.greenhouseSpecies] ?? 0
                        : null;

                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            setInspectedSpeciesId(sp.id);
                            audioEngine.playSfx('click');
                          }}
                          className={`relative w-24 shrink-0 rounded-xl border p-2 text-center transition-all cursor-pointer ${
                            isInspected
                              ? 'bg-[#2a2750] border-[#D6B875]'
                              : 'bg-[#1d1d3b] border-[#7771A8]/30 hover:border-[#D9A9C5]/60'
                          }`}
                        >
                          <FlowerThumbnailImage species={sp} colorHex={activeHex} />
                          <div className="text-[11px] font-medium text-[#F1DCCB] truncate mt-1">
                            {sp.nameFa}
                          </div>
                          <div className="text-[10px] text-[#D9A9C5]/85 mt-0.5 tabular-nums">
                            {ghCount !== null
                              ? `گلخانه: ${toPersianDigits(ghCount)}`
                              : countInBouquet > 0
                                ? `${toPersianDigits(countInBouquet)} شاخه`
                                : `${toPersianDigits(sp.colors.length)} رنگ`}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Stems Quick Selector */}
                  {draft.flowers.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-[#7771A8]/20">
                      <span className="text-[11px] text-[#D6B875] shrink-0">شاخه‌های فعلی:</span>
                      {draft.flowers.map((f, idx) => {
                        const meta = FLOWER_BY_ID[f.speciesId as FlowerSpeciesId];
                        const isSel = selectedFlowerUid === f.uid;
                        return (
                          <button
                            key={f.uid}
                            type="button"
                            onClick={() =>
                              setSelectedFlowerUid((prev) => (prev === f.uid ? null : f.uid))
                            }
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] shrink-0 cursor-pointer border ${
                              isSel
                                ? 'bg-[#D6B875]/20 border-[#D6B875] text-[#F1DCCB]'
                                : 'bg-[#202042] border-[#7771A8]/30 text-[#F1DCCB]/90'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: f.colorHex }}
                            />
                            <span>
                              {toPersianDigits(idx + 1)}. {meta?.nameFa}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: BOUQUET PRESETS & COMPOSITION */}
              {activeTab === 'layout' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BOUQUET_STYLE_PRESETS.map((preset) => {
                      const active = draft.style === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleChangeStyle(preset.id)}
                          className={`p-2.5 rounded-xl border text-right cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#7771A8]/35 border-[#D6B875]'
                              : 'bg-[#1f1f3f] border-[#7771A8]/30 hover:border-[#D9A9C5]'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#F1DCCB]">{preset.title}</div>
                          <div className="text-[10.5px] text-[#D9A9C5]/85 mt-0.5 leading-snug">
                            {preset.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <label className="block text-xs text-[#F1DCCB]">
                      <div className="flex justify-between mb-1">
                        <span>تراکم چیدمان</span>
                        <span className="tabular-nums text-[#D6B875]">
                          {toPersianDigits(Math.round(draft.density * 100))}٪
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.65}
                        max={1.35}
                        step={0.05}
                        value={draft.density}
                        onChange={(e) => {
                          const d = parseFloat(e.target.value);
                          updateDraft((cur) => ({
                            ...cur,
                            density: d,
                            flowers: computeBouquetArrangement(
                              cur.flowers,
                              cur.style,
                              d,
                              cur.bouquetScale
                            ),
                          }), true);
                        }}
                        className="w-full accent-[#D6B875]"
                      />
                    </label>

                    <label className="block text-xs text-[#F1DCCB]">
                      <div className="flex justify-between mb-1">
                        <span>اندازه کلی دسته گل</span>
                        <span className="tabular-nums text-[#D6B875]">
                          {toPersianDigits(Math.round(draft.bouquetScale * 100))}٪
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.78}
                        max={1.26}
                        step={0.04}
                        value={draft.bouquetScale}
                        onChange={(e) => {
                          const sc = parseFloat(e.target.value);
                          updateDraft((cur) => ({
                            ...cur,
                            bouquetScale: sc,
                            flowers: computeBouquetArrangement(
                              cur.flowers,
                              cur.style,
                              cur.density,
                              sc
                            ),
                          }), true);
                        }}
                        className="w-full accent-[#D9A9C5]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#7771A8]/25">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={handleAutoArrange}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D6B875] text-[#17172F] text-xs font-bold cursor-pointer"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>چیدمان خودکار متوازن</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAutoSpin((v) => !v)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                          autoSpin
                            ? 'bg-[#7771A8] border-[#D6B875] text-[#F1DCCB]'
                            : 'bg-[#202042] border-[#7771A8]/35 text-[#D9A9C5]'
                        }`}
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>{autoSpin ? 'توقف چرخش میز' : 'چرخش آرام دسته گل'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartFreshBouquet}
                      className="px-3 py-2 rounded-xl bg-[#2a213b] border border-[#D9A9C5]/35 text-xs text-[#D9A9C5] hover:text-white cursor-pointer"
                    >
                      شروع دسته گل جدید (خالی)
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: WRAPPING PAPER, RIBBONS & FINISHING DETAILS */}
              {activeTab === 'wrapping' && (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pl-1">
                  <div>
                    <div className="text-[11px] text-[#D6B875] mb-1.5">کاغذ بسته‌بندی سه‌بعدی</div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {WRAPPING_PAPERS.map((paper) => (
                        <button
                          key={paper.id}
                          type="button"
                          onClick={() =>
                            updateDraft(
                              (cur) => ({
                                ...cur,
                                wrapping: {
                                  ...cur.wrapping,
                                  paperStyle: paper.id as WrappingPaperId,
                                },
                              }),
                              true
                            )
                          }
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                            draft.wrapping.paperStyle === paper.id
                              ? 'bg-[#7771A8]/35 border-[#D6B875] text-[#F1DCCB] font-semibold'
                              : 'bg-[#202042] border-[#7771A8]/30 text-[#F1DCCB]/85'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/30"
                            style={{ backgroundColor: paper.color }}
                          />
                          <span>{paper.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[11px] text-[#D6B875] mb-1.5">مدل روبان و پاپیون</div>
                      <div className="flex flex-wrap gap-1.5">
                        {RIBBON_STYLES.map((rib) => (
                          <button
                            key={rib.id}
                            type="button"
                            onClick={() =>
                              updateDraft(
                                (cur) => ({
                                  ...cur,
                                  wrapping: {
                                    ...cur.wrapping,
                                    ribbonStyle: rib.id as RibbonStyleId,
                                  },
                                }),
                                true
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                              draft.wrapping.ribbonStyle === rib.id
                                ? 'bg-[#D9A9C5] text-[#17172F] font-bold'
                                : 'bg-[#202042] text-[#F1DCCB]'
                            }`}
                          >
                            {rib.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-[#D6B875] mb-1.5">رنگ روبان</div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {RIBBON_COLORS.map((rc) => (
                          <button
                            key={rc.id}
                            type="button"
                            title={rc.label}
                            onClick={() =>
                              updateDraft(
                                (cur) => ({
                                  ...cur,
                                  wrapping: { ...cur.wrapping, ribbonColor: rc.hex },
                                }),
                                true
                              )
                            }
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              draft.wrapping.ribbonColor === rc.hex
                                ? 'border-[#D6B875] scale-110'
                                : 'border-white/25'
                            }`}
                            style={{ backgroundColor: rc.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[11px] text-[#D6B875] mb-1">برگ‌های تزئینی اطراف</div>
                      <div className="flex flex-wrap gap-1.5">
                        {GREENERY_OPTIONS.map((gr) => (
                          <button
                            key={gr.id}
                            type="button"
                            onClick={() =>
                              updateDraft(
                                (cur) => ({
                                  ...cur,
                                  wrapping: {
                                    ...cur.wrapping,
                                    greenery: gr.id as GreeneryStyleId,
                                  },
                                }),
                                true
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                              draft.wrapping.greenery === gr.id
                                ? 'bg-[#A6BBAA] text-[#17172F] font-bold'
                                : 'bg-[#202042] text-[#F1DCCB]'
                            }`}
                          >
                            {gr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-[#D6B875] mb-1">جزئیات پایانی</div>
                      <div className="flex flex-wrap gap-1.5">
                        {FINISHING_ACCENTS.map((ac) => (
                          <button
                            key={ac.id}
                            type="button"
                            onClick={() =>
                              updateDraft(
                                (cur) => ({
                                  ...cur,
                                  wrapping: {
                                    ...cur.wrapping,
                                    accent: ac.id as FinishingAccentId,
                                  },
                                }),
                                true
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                              draft.wrapping.accent === ac.id
                                ? 'bg-[#D6B875] text-[#17172F] font-bold'
                                : 'bg-[#202042] text-[#F1DCCB]'
                            }`}
                          >
                            {ac.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Personal Botanical Message Card */}
                  <div className="pt-1 border-t border-[#7771A8]/25 flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 text-xs text-[#F1DCCB] cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={draft.wrapping.hasCard}
                        onChange={(e) =>
                          updateDraft(
                            (cur) => ({
                              ...cur,
                              wrapping: { ...cur.wrapping, hasCard: e.target.checked },
                            }),
                            true
                          )
                        }
                        className="w-4 h-4 accent-[#D6B875]"
                      />
                      <span>کارت یادداشت دست‌نویس روی دسته گل</span>
                    </label>
                    {draft.wrapping.hasCard && (
                      <input
                        type="text"
                        maxLength={65}
                        value={draft.wrapping.cardText}
                        onChange={(e) =>
                          updateDraft((cur) => ({
                            ...cur,
                            wrapping: { ...cur.wrapping, cardText: e.target.value },
                          }))
                        }
                        placeholder="متن کوتاه یادداشت روی کارت..."
                        className="flex-1 min-w-[200px] rounded-xl bg-[#202042] border border-[#7771A8]/40 px-3 py-1.5 text-xs text-[#F1DCCB] outline-none focus:border-[#D6B875]"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: SAVED BOUQUETS GALLERY */}
              {activeTab === 'saved' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs text-[#D9A9C5]">
                      تمامی دسته‌گل‌های شما با جزئیات کامل در حافظه مرورگر ذخیره می‌شوند
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleStartFreshBouquet}
                        className="px-3 py-1.5 rounded-xl bg-[#212142] border border-[#7771A8]/35 text-xs text-[#F1DCCB] cursor-pointer"
                      >
                        ساخت دسته گل جدید
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenSaveDialog}
                        className="px-3.5 py-1.5 rounded-xl bg-[#D6B875] text-[#17172F] text-xs font-bold cursor-pointer"
                      >
                        ذخیره دسته گل فعلی
                      </button>
                    </div>
                  </div>

                  {savedBouquets.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#D9A9C5]/80">
                      هنوز دسته‌گلی ذخیره نکرده‌اید.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                      {savedBouquets.map((bq) => {
                        const isActive = bq.id === draft.id;
                        const styleTitle =
                          BOUQUET_STYLE_PRESETS.find((p) => p.id === bq.style)?.title ?? '';
                        const paperLabel =
                          WRAPPING_PAPERS.find((w) => w.id === bq.wrapping.paperStyle)?.label ?? '';

                        return (
                          <div
                            key={bq.id}
                            className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                              isActive
                                ? 'bg-[#2a2750] border-[#D6B875]'
                                : 'bg-[#1f1f3f] border-[#7771A8]/30'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold text-[#F1DCCB] truncate">
                                  {bq.name}
                                </span>
                                {savedBouquets.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => deleteSavedBouquet(bq.id)}
                                    aria-label="حذف دسته گل"
                                    className="p-1 rounded-lg text-[#D9A9C5]/80 hover:text-white cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="text-[10.5px] text-[#D9A9C5] mt-1">
                                {toPersianDigits(bq.flowers.length)} شاخه · {styleTitle} · {paperLabel}
                              </div>
                              <div className="text-[10px] text-[#F1DCCB]/60 mt-0.5">
                                {formatPersianDate(bq.updatedAt)}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  loadSavedBouquetIntoDraft(bq.id);
                                  setSelectedFlowerUid(null);
                                  audioEngine.playSfx('sparkle');
                                  showToast(`«${bq.name}» روی میز کار باز شد`);
                                }}
                                className="flex-1 py-1.5 rounded-lg bg-[#7771A8] text-[#F1DCCB] text-[11px] font-semibold cursor-pointer"
                              >
                                باز کردن و ویرایش
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  loadSavedBouquetIntoDraft(bq.id);
                                  setSelectedFlowerUid(null);
                                  setPresentationMode(true);
                                  audioEngine.playSfx('portal');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#D6B875]/20 border border-[#D6B875]/45 text-[#D6B875] text-[11px] cursor-pointer"
                              >
                                نمایش
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Save Bouquet Modal */}
      {saveDialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0d0d1f]/80 flex items-center justify-center p-4"
          onClick={() => setSaveDialogOpen(false)}
        >
          <form
            onSubmit={handleConfirmSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#17172F] border border-[#D6B875]/50 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SparklesIcon className="w-5 h-5 text-[#D6B875]" />
                <h3 className="text-base sm:text-lg font-bold text-[#F1DCCB]">
                  ذخیره دسته گل در کلکسیون
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSaveDialogOpen(false)}
                className="p-2 rounded-xl bg-[#242447] text-[#F1DCCB] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-[#D9A9C5] mb-1.5">
                یک نام یادگاری برای این دسته گل بنویسید
              </label>
              <input
                required
                value={saveNameInput}
                onChange={(e) => setSaveNameInput(e.target.value)}
                placeholder="مثلاً: دسته گل ماهگرد پاییزی"
                className="w-full rounded-xl bg-[#212142] border border-[#7771A8]/45 px-3 py-2.5 text-sm text-[#F1DCCB] outline-none focus:border-[#D6B875]"
              />
            </div>

            <div className="text-xs text-[#F1DCCB]/80">
              تعداد شاخه‌ها: {toPersianDigits(draft.flowers.length)} · سبک:{' '}
              {BOUQUET_STYLE_PRESETS.find((p) => p.id === draft.style)?.title}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-l from-[#D6B875] to-[#D9A9C5] text-[#17172F] font-bold text-sm cursor-pointer"
            >
              ثبت و نگهداری دسته گل
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
