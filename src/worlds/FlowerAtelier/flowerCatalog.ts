import type { PlantSpecies } from '../../core/types';

export type FlowerCategoryId =
  | 'all'
  | 'roses'
  | 'bulbs_peonies'
  | 'garden_field'
  | 'exotic_spikes'
  | 'greenhouse';

export type FlowerArchetype =
  | 'rose'
  | 'peony'
  | 'lily'
  | 'tulip'
  | 'sunflower'
  | 'daisy'
  | 'chrysanthemum'
  | 'babys_breath'
  | 'lavender'
  | 'orchid'
  | 'hydrangea'
  | 'alstroemeria'
  | 'iris'
  | 'lotus';

export type FlowerSpeciesId =
  | 'rose_classic'
  | 'rose_white'
  | 'rose_red'
  | 'rose_pink'
  | 'peony'
  | 'lily'
  | 'tulip_classic'
  | 'tulip_white'
  | 'tulip_pink'
  | 'sunflower'
  | 'daisy'
  | 'chrysanthemum'
  | 'babys_breath'
  | 'lavender'
  | 'orchid'
  | 'hydrangea'
  | 'alstroemeria'
  | 'iris'
  | 'gh_dream_rose'
  | 'gh_moon_lavender'
  | 'gh_crystal_lotus'
  | 'gh_golden_sun'
  | 'gh_night_orchid'
  | 'gh_star_cactus';

export interface FlowerColorOption {
  id: string;
  label: string;
  hex: string;
  innerHex: string;
}

export interface FlowerSpeciesMeta {
  id: FlowerSpeciesId;
  nameFa: string;
  botanicalNote: string;
  category: Exclude<FlowerCategoryId, 'all'>;
  archetype: FlowerArchetype;
  defaultColor: string;
  colors: FlowerColorOption[];
  headRadius: number;
  stemThickness: number;
  stemHeightBias: number;
  isFiller?: boolean;
  greenhouseSpecies?: PlantSpecies;
}

export type BouquetStyleId =
  | 'classic_round'
  | 'romantic_loose'
  | 'vertical_elegant'
  | 'wildflower'
  | 'luxury_dense'
  | 'minimalist';

export interface BouquetStylePresetMeta {
  id: BouquetStyleId;
  title: string;
  subtitle: string;
  defaultDensity: number;
  defaultScale: number;
}

export type WrappingPaperId =
  | 'matte_cream'
  | 'soft_pink'
  | 'white_textured'
  | 'kraft'
  | 'lavender'
  | 'sage_green'
  | 'translucent_floral'
  | 'premium_layered';

export interface WrappingPaperMeta {
  id: WrappingPaperId;
  label: string;
  color: string;
  innerColor: string;
  roughness: number;
  translucent?: boolean;
  layered?: boolean;
  pattern: 'matte' | 'textured' | 'kraft' | 'floral_film';
}

export type RibbonStyleId =
  | 'satin'
  | 'velvet'
  | 'organza'
  | 'thin_cord'
  | 'double_layer'
  | 'grand_bow';

export interface RibbonStyleMeta {
  id: RibbonStyleId;
  label: string;
  roughness: number;
  sheen: number;
  opacity: number;
  scale: number;
}

export type GreeneryStyleId = 'none' | 'eucalyptus' | 'fern' | 'ivy_mix';
export type FinishingAccentId = 'none' | 'pearl_pins' | 'wax_seal' | 'baby_star_twigs';

export const FLOWER_CATEGORIES: { id: FlowerCategoryId; label: string }[] = [
  { id: 'all', label: 'همه گل‌ها' },
  { id: 'roses', label: 'رزها' },
  { id: 'bulbs_peonies', label: 'پئونی، لاله و لیلیوم' },
  { id: 'garden_field', label: 'گل‌های باغی و مزرعه' },
  { id: 'exotic_spikes', label: 'ارکیده، زنبق و ادریسی' },
  { id: 'greenhouse', label: 'برداشت گلخانه' },
];

export const FLOWER_CATALOG: FlowerSpeciesMeta[] = [
  {
    id: 'rose_classic',
    nameFa: 'رز باغی کلاسیک',
    botanicalNote: 'گلبرگ‌های مخملی پیچ‌خورده با قلب گرم',
    category: 'roses',
    archetype: 'rose',
    defaultColor: '#e7a994',
    colors: [
      { id: 'apricot', label: 'زردآلویی شامپاینی', hex: '#e7a994', innerHex: '#c96f55' },
      { id: 'champagne', label: 'کرم عسلی', hex: '#efe0c6', innerHex: '#d4ab7d' },
      { id: 'amber', label: 'طلایی گرم', hex: '#e6b85c', innerHex: '#b87624' },
      { id: 'terracotta', label: 'مرجانی کلاسیک', hex: '#d87062', innerHex: '#963b33' },
    ],
    headRadius: 0.125,
    stemThickness: 0.011,
    stemHeightBias: 0.02,
  },
  {
    id: 'rose_white',
    nameFa: 'رز سفید',
    botanicalNote: 'گلبرگ‌های شیری با سایه ملایم عاجی',
    category: 'roses',
    archetype: 'rose',
    defaultColor: '#f7f3eb',
    colors: [
      { id: 'ivory', label: 'سفید عاجی', hex: '#f7f3eb', innerHex: '#e6d8c3' },
      { id: 'snow', label: 'سفید برفی', hex: '#fbfbfc', innerHex: '#dde5df' },
      { id: 'blush_edge', label: 'سفید سایه‌رز', hex: '#f7edf0', innerHex: '#dfb1bd' },
    ],
    headRadius: 0.128,
    stemThickness: 0.011,
    stemHeightBias: 0.03,
  },
  {
    id: 'rose_red',
    nameFa: 'رز قرمز مخملی',
    botanicalNote: 'قرمز عمیق مخملی با لبه‌های لطیف',
    category: 'roses',
    archetype: 'rose',
    defaultColor: '#b9293a',
    colors: [
      { id: 'crimson', label: 'قرمز یاقوتی', hex: '#b9293a', innerHex: '#630c18' },
      { id: 'burgundy', label: 'زرشکی تیره', hex: '#8b1d32', innerHex: '#460814' },
      { id: 'scarlet', label: 'قرمز روشن', hex: '#d63a47', innerHex: '#841722' },
    ],
    headRadius: 0.13,
    stemThickness: 0.011,
    stemHeightBias: 0.04,
  },
  {
    id: 'rose_pink',
    nameFa: 'رز صورتی',
    botanicalNote: 'صورتی لطیف با لایه‌های متراکم و شاعرانه',
    category: 'roses',
    archetype: 'rose',
    defaultColor: '#e69fb6',
    colors: [
      { id: 'blush', label: 'صورتی پودری', hex: '#e69fb6', innerHex: '#bf5e81' },
      { id: 'rosewood', label: 'رز چوبی', hex: '#d87895', innerHex: '#943c59' },
      { id: 'pastel_peach', label: 'هلویی رزی', hex: '#f0b6a6', innerHex: '#cf7467' },
    ],
    headRadius: 0.125,
    stemThickness: 0.011,
    stemHeightBias: 0.02,
  },
  {
    id: 'peony',
    nameFa: 'پئونی (صدتومانی)',
    botanicalNote: 'گلبرگ‌های پرچین ابری با پرچم‌های طلایی',
    category: 'bulbs_peonies',
    archetype: 'peony',
    defaultColor: '#ebb3c4',
    colors: [
      { id: 'blush_peony', label: 'صورتی ابری', hex: '#ebb3c4', innerHex: '#c86e8e' },
      { id: 'coral_charm', label: 'مرجانی روشن', hex: '#eb8f82', innerHex: '#c7594b' },
      { id: 'milk_peony', label: 'سفید صدفی', hex: '#f6eff1', innerHex: '#e2c3cc' },
      { id: 'magenta_peony', label: 'سرخابی گرم', hex: '#c8507c', innerHex: '#7d2044' },
    ],
    headRadius: 0.155,
    stemThickness: 0.013,
    stemHeightBias: 0.01,
  },
  {
    id: 'lily',
    nameFa: 'لیلیوم',
    botanicalNote: 'شش گلبرگ ستاره‌ای کشیده با بساک‌های کهربایی',
    category: 'bulbs_peonies',
    archetype: 'lily',
    defaultColor: '#f8f4ee',
    colors: [
      { id: 'casablanca', label: 'سفید کازابلانکا', hex: '#f8f4ee', innerHex: '#c9d696' },
      { id: 'stargazer', label: 'صورتی شرقی', hex: '#e288ab', innerHex: '#9d2b5c' },
      { id: 'amber_lily', label: 'زرد طلایی', hex: '#efc768', innerHex: '#c47924' },
      { id: 'apricot_lily', label: 'نارنجی ملایم', hex: '#ea9867', innerHex: '#b34b22' },
    ],
    headRadius: 0.17,
    stemThickness: 0.013,
    stemHeightBias: 0.11,
  },
  {
    id: 'tulip_classic',
    nameFa: 'لاله باغی',
    botanicalNote: 'جام شش‌گلبرگی خوش‌تراش روی ساقه لطیف',
    category: 'bulbs_peonies',
    archetype: 'tulip',
    defaultColor: '#cf3a4a',
    colors: [
      { id: 'scarlet_tulip', label: 'قرمز لاله‌ای', hex: '#cf3a4a', innerHex: '#7d1522' },
      { id: 'sunny_tulip', label: 'زرد آفتابی', hex: '#edc44b', innerHex: '#c47d19' },
      { id: 'plum_tulip', label: 'بنفش آلو', hex: '#7a457c', innerHex: '#431a47' },
      { id: 'coral_tulip', label: 'نارنجی مرجانی', hex: '#e67553', innerHex: '#aa3721' },
    ],
    headRadius: 0.095,
    stemThickness: 0.011,
    stemHeightBias: 0.04,
  },
  {
    id: 'tulip_white',
    nameFa: 'لاله سفید',
    botanicalNote: 'جام سفید یخی با ته سبز بهاری',
    category: 'bulbs_peonies',
    archetype: 'tulip',
    defaultColor: '#f6f5ef',
    colors: [
      { id: 'ice_white', label: 'سفید یخی', hex: '#f6f5ef', innerHex: '#d5dfc2' },
      { id: 'cream_silk', label: 'کرم شیری', hex: '#f2e8d4', innerHex: '#d6c59c' },
    ],
    headRadius: 0.095,
    stemThickness: 0.011,
    stemHeightBias: 0.04,
  },
  {
    id: 'tulip_pink',
    nameFa: 'لاله صورتی',
    botanicalNote: 'گلبرگ‌های صورتی بهاری با حاشیه ظریف',
    category: 'bulbs_peonies',
    archetype: 'tulip',
    defaultColor: '#eb9eb8',
    colors: [
      { id: 'spring_pink', label: 'صورتی بهاری', hex: '#eb9eb8', innerHex: '#c66187' },
      { id: 'soft_rose', label: 'رز کمرنگ', hex: '#f2c5d3', innerHex: '#d2869e' },
      { id: 'peach_tulip', label: 'هلویی ملایم', hex: '#f2b19a', innerHex: '#cf6f57' },
    ],
    headRadius: 0.095,
    stemThickness: 0.011,
    stemHeightBias: 0.04,
  },
  {
    id: 'sunflower',
    nameFa: 'آفتابگردان',
    botanicalNote: 'میانه دانه‌دار مارپیچی با طوقه گلبرگ‌های طلایی',
    category: 'garden_field',
    archetype: 'sunflower',
    defaultColor: '#ecc039',
    colors: [
      { id: 'golden', label: 'زرد آفتابی', hex: '#ecc039', innerHex: '#4f3119' },
      { id: 'autumn', label: 'طلایی پاییزی', hex: '#e59a2e', innerHex: '#432512' },
      { id: 'velvet_bronze', label: 'برنزی قرمزگون', hex: '#c85b2f', innerHex: '#3c1f12' },
    ],
    headRadius: 0.165,
    stemThickness: 0.016,
    stemHeightBias: 0.09,
  },
  {
    id: 'daisy',
    nameFa: 'بابونه (دیزی)',
    botanicalNote: 'مرکز گنبدی طلایی و گلبرگ‌های ظریف و شاداب',
    category: 'garden_field',
    archetype: 'daisy',
    defaultColor: '#f7f5f0',
    colors: [
      { id: 'white_daisy', label: 'سفید برفی', hex: '#f7f5f0', innerHex: '#e6b83c' },
      { id: 'pink_daisy', label: 'صورتی ملایم', hex: '#f2b9cb', innerHex: '#e6b83c' },
      { id: 'butter_daisy', label: 'زرد پاستلی', hex: '#f5e296', innerHex: '#d69727' },
    ],
    headRadius: 0.105,
    stemThickness: 0.0085,
    stemHeightBias: 0.03,
  },
  {
    id: 'chrysanthemum',
    nameFa: 'داوودی پوم‌پوم',
    botanicalNote: 'گلوله متراکم از گلبرگ‌های قاشقی در هم تنیده',
    category: 'garden_field',
    archetype: 'chrysanthemum',
    defaultColor: '#f0e7dc',
    colors: [
      { id: 'cream_mum', label: 'سفید کرمی', hex: '#f0e7dc', innerHex: '#cfbe9a' },
      { id: 'lilac_mum', label: 'بنفش یاسی', hex: '#be9cd4', innerHex: '#7d5599' },
      { id: 'mustard_mum', label: 'طلایی خردلی', hex: '#ddb04b', innerHex: '#9d6a1a' },
      { id: 'rose_mum', label: 'رز پاییزی', hex: '#d87d92', innerHex: '#8d364d' },
    ],
    headRadius: 0.135,
    stemThickness: 0.012,
    stemHeightBias: 0.02,
  },
  {
    id: 'babys_breath',
    nameFa: 'ژیپسوفیلا (نفس کودک)',
    botanicalNote: 'ابر لطیف از شکوفه‌های ریز ستاره‌ای سفید',
    category: 'garden_field',
    archetype: 'babys_breath',
    defaultColor: '#faf8f6',
    colors: [
      { id: 'cloud_white', label: 'سفید ابری', hex: '#faf8f6', innerHex: '#dce3d2' },
      { id: 'blush_mist', label: 'صورتی بسیار ملایم', hex: '#f6dfe7', innerHex: '#d6aebc' },
    ],
    headRadius: 0.125,
    stemThickness: 0.007,
    stemHeightBias: 0.06,
    isFiller: true,
  },
  {
    id: 'lavender',
    nameFa: 'اسطوخودوس',
    botanicalNote: 'سنبل‌های معطر بنفش روی ساقه نقره‌سبز',
    category: 'garden_field',
    archetype: 'lavender',
    defaultColor: '#8d7cc8',
    colors: [
      { id: 'provence', label: 'بنفش پرووانس', hex: '#8d7cc8', innerHex: '#56438e' },
      { id: 'royal', label: 'بنفش سلطنتی', hex: '#6f59b4', innerHex: '#3f2e77' },
      { id: 'lilac_mist', label: 'یاسی روشن', hex: '#b6a5df', innerHex: '#7b68ab' },
    ],
    headRadius: 0.075,
    stemThickness: 0.008,
    stemHeightBias: 0.12,
    isFiller: true,
  },
  {
    id: 'orchid',
    nameFa: 'ارکیده فالانوپسیس',
    botanicalNote: 'شاخه کمانی با شکوفه‌های تقارنی و لبک نقش‌دار',
    category: 'exotic_spikes',
    archetype: 'orchid',
    defaultColor: '#f5f0f4',
    colors: [
      { id: 'white_magenta', label: 'سفید با قلب ارغوانی', hex: '#f5f0f4', innerHex: '#b43e7c' },
      { id: 'royal_orchid', label: 'بنفش شاهانه', hex: '#b86ac7', innerHex: '#6c217d' },
      { id: 'pastel_pink', label: 'صورتی خال‌دار', hex: '#ebb0ca', innerHex: '#b34176' },
      { id: 'lime_ivory', label: 'سبز لیمویی ملایم', hex: '#dce7b5', innerHex: '#92a656' },
    ],
    headRadius: 0.14,
    stemThickness: 0.01,
    stemHeightBias: 0.14,
  },
  {
    id: 'hydrangea',
    nameFa: 'هورتانسیا (ادریسی)',
    botanicalNote: 'خوشه گنبدی پرشکوفه با گلچه‌های لطیف کاغذی',
    category: 'exotic_spikes',
    archetype: 'hydrangea',
    defaultColor: '#98bddf',
    colors: [
      { id: 'sky_blue', label: 'آبی آسمانی', hex: '#98bddf', innerHex: '#6e94bf' },
      { id: 'lilac_cloud', label: 'یاسی پاستلی', hex: '#baa8dc', innerHex: '#8d78b8' },
      { id: 'rose_antique', label: 'صورتی آنتیک', hex: '#dca3b7', innerHex: '#b06d86' },
      { id: 'ivory_cloud', label: 'سفید شیری', hex: '#f2f1e9', innerHex: '#ccd6c1' },
    ],
    headRadius: 0.175,
    stemThickness: 0.014,
    stemHeightBias: 0.0,
  },
  {
    id: 'alstroemeria',
    nameFa: 'آلسترومریا',
    botanicalNote: 'دسته چندشکوفه با گلبرگ‌های رگه‌دار ظریف',
    category: 'exotic_spikes',
    archetype: 'alstroemeria',
    defaultColor: '#eb9b98',
    colors: [
      { id: 'coral_pink', label: 'صورتی مرجانی', hex: '#eb9b98', innerHex: '#b8424d' },
      { id: 'ivory_stripe', label: 'سفید خط‌دار', hex: '#f6efe8', innerHex: '#c6687f' },
      { id: 'golden_orange', label: 'نارنجی طلایی', hex: '#eea55b', innerHex: '#b34c24' },
      { id: 'lavender_alstro', label: 'یاسی ملایم', hex: '#bfa0d6', innerHex: '#6c428c' },
    ],
    headRadius: 0.125,
    stemThickness: 0.0095,
    stemHeightBias: 0.07,
  },
  {
    id: 'iris',
    nameFa: 'زنبق (آیریس)',
    botanicalNote: 'سه پرچم افراشته و سه گلبرگ آویزان با تاج طلایی',
    category: 'exotic_spikes',
    archetype: 'iris',
    defaultColor: '#665bb8',
    colors: [
      { id: 'indigo_iris', label: 'بنفش لاجوردی', hex: '#665bb8', innerHex: '#e6b83f' },
      { id: 'cobalt_iris', label: 'آبی کبالت', hex: '#4f73c7', innerHex: '#e6b83f' },
      { id: 'silver_white', label: 'سفید نقره‌ای', hex: '#eef1f6', innerHex: '#d9b54e' },
      { id: 'gold_iris', label: 'زرد طلایی', hex: '#e3bb4a', innerHex: '#9d6219' },
    ],
    headRadius: 0.13,
    stemThickness: 0.011,
    stemHeightBias: 0.13,
  },
  // Greenhouse-linked special varieties
  {
    id: 'gh_dream_rose',
    nameFa: 'رز رؤیایی گلخانه',
    botanicalNote: 'پرورش‌یافته در گلخانه شما با گلبرگ‌های مخملی',
    category: 'greenhouse',
    archetype: 'rose',
    defaultColor: '#D9A9C5',
    colors: [{ id: 'gh_rose', label: 'رز رؤیایی', hex: '#D9A9C5', innerHex: '#a34f7f' }],
    headRadius: 0.132,
    stemThickness: 0.011,
    stemHeightBias: 0.03,
    greenhouseSpecies: 'dream_rose',
  },
  {
    id: 'gh_moon_lavender',
    nameFa: 'اسطوخودوس مهتاب',
    botanicalNote: 'شاخه خوشبو و شب‌رنگ پرورش‌یافته در گلخانه',
    category: 'greenhouse',
    archetype: 'lavender',
    defaultColor: '#7771A8',
    colors: [{ id: 'gh_lav', label: 'مهتاب بنفش', hex: '#7771A8', innerHex: '#4b4578' }],
    headRadius: 0.08,
    stemThickness: 0.0085,
    stemHeightBias: 0.13,
    isFiller: true,
    greenhouseSpecies: 'moon_lavender',
  },
  {
    id: 'gh_crystal_lotus',
    nameFa: 'نیلوفر بلورین',
    botanicalNote: 'گل کمیاب گلخانه با درخشش فیروزه‌ای',
    category: 'greenhouse',
    archetype: 'lotus',
    defaultColor: '#8bd8e6',
    colors: [{ id: 'gh_lotus', label: 'فیروزه بلورین', hex: '#8bd8e6', innerHex: '#4f99ac' }],
    headRadius: 0.145,
    stemThickness: 0.013,
    stemHeightBias: 0.05,
    greenhouseSpecies: 'crystal_lotus',
  },
  {
    id: 'gh_golden_sun',
    nameFa: 'آفتابگردان طلایی گلخانه',
    botanicalNote: 'آفتابگردان درخشان پرورش‌یافته با نور گلخانه',
    category: 'greenhouse',
    archetype: 'sunflower',
    defaultColor: '#D6B875',
    colors: [{ id: 'gh_sun', label: 'طلای گرم', hex: '#D6B875', innerHex: '#5c3818' }],
    headRadius: 0.165,
    stemThickness: 0.016,
    stemHeightBias: 0.09,
    greenhouseSpecies: 'golden_sun',
  },
  {
    id: 'gh_night_orchid',
    nameFa: 'ارکیده شب گلخانه',
    botanicalNote: 'ارکیده نجیب بنفش پرورش‌یافته در گلخانه',
    category: 'greenhouse',
    archetype: 'orchid',
    defaultColor: '#c486d9',
    colors: [{ id: 'gh_orch', label: 'بنفش شب', hex: '#c486d9', innerHex: '#6b2784' }],
    headRadius: 0.145,
    stemThickness: 0.01,
    stemHeightBias: 0.14,
    greenhouseSpecies: 'night_orchid',
  },
  {
    id: 'gh_star_cactus',
    nameFa: 'شکوفه کاکتوس ستاره‌ای',
    botanicalNote: 'تک‌گل کمیاب صورتی از کاکتوس گلخانه',
    category: 'greenhouse',
    archetype: 'daisy',
    defaultColor: '#e8b4c8',
    colors: [{ id: 'gh_cac', label: 'صورتی ستاره‌ای', hex: '#e8b4c8', innerHex: '#7da688' }],
    headRadius: 0.115,
    stemThickness: 0.012,
    stemHeightBias: 0.02,
    greenhouseSpecies: 'star_cactus',
  },
];

export const FLOWER_BY_ID: Record<FlowerSpeciesId, FlowerSpeciesMeta> = Object.fromEntries(
  FLOWER_CATALOG.map((f) => [f.id, f])
) as Record<FlowerSpeciesId, FlowerSpeciesMeta>;

export const BOUQUET_STYLE_PRESETS: BouquetStylePresetMeta[] = [
  {
    id: 'classic_round',
    title: 'دسته گل گرد کلاسیک',
    subtitle: 'گنبد متوازن با چرخش مارپیچ منظم',
    defaultDensity: 1.0,
    defaultScale: 1.0,
  },
  {
    id: 'romantic_loose',
    title: 'چیدمان رمانتیک آزاد',
    subtitle: 'باغی و رها با اختلاف ارتفاع شاعرانه',
    defaultDensity: 0.95,
    defaultScale: 1.06,
  },
  {
    id: 'vertical_elegant',
    title: 'آرایش عمودی باشکوه',
    subtitle: 'کشیده و اشرافی با شاخه‌های بلند مرکزی',
    defaultDensity: 0.92,
    defaultScale: 1.04,
  },
  {
    id: 'wildflower',
    title: 'دسته گل صحرایی',
    subtitle: 'پرانرژی، زاویه‌دار و الهام‌گرفته از دشت',
    defaultDensity: 0.98,
    defaultScale: 1.05,
  },
  {
    id: 'luxury_dense',
    title: 'لوکس و پرپشت',
    subtitle: 'تراکم بالا و باوقار با شکوفه‌های درشت',
    defaultDensity: 1.25,
    defaultScale: 1.08,
  },
  {
    id: 'minimalist',
    title: 'مینیمال مدرن',
    subtitle: 'ساده، نفس‌گیر و متمرکز بر فرم شاخه‌ها',
    defaultDensity: 0.72,
    defaultScale: 0.96,
  },
];

export const WRAPPING_PAPERS: WrappingPaperMeta[] = [
  {
    id: 'matte_cream',
    label: 'کاغذ مات کرم',
    color: '#efe4d2',
    innerColor: '#faf4ea',
    roughness: 0.88,
    pattern: 'matte',
  },
  {
    id: 'soft_pink',
    label: 'کاغذ صورتی ملایم',
    color: '#ecc6d3',
    innerColor: '#f8e6ec',
    roughness: 0.84,
    pattern: 'matte',
  },
  {
    id: 'white_textured',
    label: 'سفید بافت‌دار',
    color: '#f5f2ec',
    innerColor: '#ffffff',
    roughness: 0.92,
    pattern: 'textured',
  },
  {
    id: 'kraft',
    label: 'کاغذ کرافت طبیعی',
    color: '#b8946e',
    innerColor: '#cfb08c',
    roughness: 0.94,
    pattern: 'kraft',
  },
  {
    id: 'lavender',
    label: 'کاغذ اسطوخودوسی',
    color: '#c4b8df',
    innerColor: '#e4ddf3',
    roughness: 0.85,
    pattern: 'matte',
  },
  {
    id: 'sage_green',
    label: 'سبز مریم‌گلی',
    color: '#a7bea9',
    innerColor: '#dce6dc',
    roughness: 0.87,
    pattern: 'textured',
  },
  {
    id: 'translucent_floral',
    label: 'پوشش نیمه‌شفاف گل‌دار',
    color: '#f6f0f4',
    innerColor: '#ffffff',
    roughness: 0.34,
    translucent: true,
    pattern: 'floral_film',
  },
  {
    id: 'premium_layered',
    label: 'دولایه اشرافی',
    color: '#252645',
    innerColor: '#f3e3d0',
    roughness: 0.72,
    layered: true,
    pattern: 'textured',
  },
];

export const RIBBON_STYLES: RibbonStyleMeta[] = [
  { id: 'satin', label: 'روبان ساتن', roughness: 0.22, sheen: 0.45, opacity: 1, scale: 1 },
  { id: 'velvet', label: 'روبان مخمل', roughness: 0.88, sheen: 1.0, opacity: 1, scale: 1.04 },
  { id: 'organza', label: 'روبان ارگانزا', roughness: 0.35, sheen: 0.3, opacity: 0.68, scale: 1.08 },
  { id: 'thin_cord', label: 'بند باریک ظریف', roughness: 0.72, sheen: 0.15, opacity: 1, scale: 0.62 },
  { id: 'double_layer', label: 'روبان دولایه', roughness: 0.28, sheen: 0.65, opacity: 1, scale: 1.15 },
  { id: 'grand_bow', label: 'پاپیون مجلل بزرگ', roughness: 0.25, sheen: 0.55, opacity: 1, scale: 1.38 },
];

export const RIBBON_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'champagne_gold', label: 'طلایی شامپاینی', hex: '#d6b875' },
  { id: 'dusty_rose', label: 'رز کمرنگ', hex: '#d48aa5' },
  { id: 'ivory', label: 'سفید عاجی', hex: '#f3eadb' },
  { id: 'burgundy', label: 'زرشکی مخملی', hex: '#862337' },
  { id: 'sage', label: 'سبز مریم‌گلی', hex: '#89a38e' },
  { id: 'lavender', label: 'اسطوخودوسی', hex: '#8b7fb8' },
  { id: 'midnight', label: 'سرمه‌ای شب', hex: '#26294b' },
];

export const GREENERY_OPTIONS: { id: GreeneryStyleId; label: string }[] = [
  { id: 'none', label: 'بدون برگ اضافه' },
  { id: 'eucalyptus', label: 'اکالیپتوس نقره‌ای' },
  { id: 'fern', label: 'سرخس ظریف' },
  { id: 'ivy_mix', label: 'ترکیب پیچک و شمشاد' },
];

export const FINISHING_ACCENTS: { id: FinishingAccentId; label: string }[] = [
  { id: 'none', label: 'ساده و خالص' },
  { id: 'pearl_pins', label: 'سنجاق‌های مرواریدی' },
  { id: 'wax_seal', label: 'مُهر موم طلایی' },
  { id: 'baby_star_twigs', label: 'شاخک‌های ستاره‌ای' },
];
