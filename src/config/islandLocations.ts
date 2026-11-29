import type { WorldId } from '../core/types';

export interface IslandLocationLabelConfig {
  id: Exclude<WorldId, 'island'>;
  title: string;
  subtitle: string;
  /** Vertical offset above the building plinth for the floating caption */
  labelHeight: number;
  /** Subtle horizontal nudge [x, z] to avoid neighboring roofs/labels */
  labelOffset?: [number, number];
  /** Min/max camera distance where the label fades softly */
  fadeMinDistance?: number;
  fadeMaxDistance?: number;
}

export const ISLAND_LOCATION_LABELS: Record<Exclude<WorldId, 'island'>, IslandLocationLabelConfig> = {
  atelier: {
    id: 'atelier',
    title: 'گلفروشی',
    subtitle: 'هنر چیدن شکوفه‌ها و رنگ‌ها',
    labelHeight: 2.35,
    labelOffset: [0.65, 0.15],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  greenhouse: {
    id: 'greenhouse',
    title: 'گلخانه',
    subtitle: 'تماشای آرام رشد زندگی',
    labelHeight: 2.15,
    labelOffset: [0.7, 0.25],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  observatory: {
    id: 'observatory',
    title: 'رصدخانه',
    subtitle: 'خیره به دورترین رویاها',
    labelHeight: 3.05,
    labelOffset: [0.15, 0],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  aquarium: {
    id: 'aquarium',
    title: 'آکواریوم',
    subtitle: 'دنیای آرام نور و آب',
    labelHeight: 2.05,
    labelOffset: [0.25, 0.3],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  music: {
    id: 'music',
    title: 'اتاق موسیقی',
    subtitle: 'جایی که خاطره‌ها می‌نوازند',
    labelHeight: 2.35,
    labelOffset: [-0.55, 0.35],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  museum: {
    id: 'museum',
    title: 'موزه خیال',
    subtitle: 'تالار قاب‌ها و یادگارها',
    labelHeight: 2.85,
    labelOffset: [-0.45, -0.15],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  home: {
    id: 'home',
    title: 'عمارت رؤیایی',
    subtitle: 'خانه‌ای گرم میان باغ',
    labelHeight: 2.7,
    labelOffset: [0.35, 0.1],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 38,
  },
  cat: {
    id: 'cat',
    title: 'کلبه نارنگی',
    subtitle: 'پناهگاه دنج همبازی مهربان',
    labelHeight: 1.85,
    labelOffset: [0, 0.85],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  wishes: {
    id: 'wishes',
    title: 'آسمان آرزوها',
    subtitle: 'سپُردن رویاها به ستاره‌ها',
    labelHeight: 2.85,
    labelOffset: [-0.15, -0.3],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
  cafe: {
    id: 'cafe',
    title: 'کافه ابرها',
    subtitle: 'عطر قهوه بر فراز ابرها',
    labelHeight: 2.65,
    labelOffset: [-0.65, -0.15],
    fadeMinDistance: 4.5,
    fadeMaxDistance: 36,
  },
};
