import { CatalogCardItem, VideoEffects } from '../types/editor';
import { GENERATED_IMAGES } from './filmoraCatalog';

export const FILTER_CATEGORIES = [
  'Trending',
  'Picks',
  'Christmas',
  'Autumn',
  'Vibe',
  'Food',
  'Mono',
  'Basic',
  'Film',
  'Night',
  'Scenery',
  'Portrait',
  'Horror',
  'Love',
  'Retro',
] as const;

export type FilterCategory = (typeof FILTER_CATEGORIES)[number];

export interface ProFilterItem {
  id: string;
  name: string;
  category: FilterCategory;
  thumbnail: string;
  cssFilter: string;
}

export interface ProPresetItem {
  id: string;
  name: string;
  desc: string;
  thumbnail: string;
  proFilterId: string;
  proFilterCss: string;
  effectsPatch: Partial<VideoEffects>;
}

const LOCAL_MEDIA_IMAGES = {
  ...GENERATED_IMAGES,
  scifiCyber: '/src/assets/images/fx_glitch_cyber_portrait_1796285431750.jpg',
  horrorThriller: '/src/assets/images/fx_neon_light_tunnel_1796285434296.jpg',
  weddingRomance: '/src/assets/images/fx_nature_mist_waterfall_1796285433210.jpg',
  fireExplosion: '/src/assets/images/fx_fire_explosion_sparks_1796285432093.jpg',
  winterChristmas: '/src/assets/images/fx_holiday_bokeh_lights_1796285436771.jpg',
  retroVhs: '/src/assets/images/fx_retro_vhs_street_1796285432822.jpg',
};

const THUMB_POOL = [
  LOCAL_MEDIA_IMAGES.travelVlog,
  LOCAL_MEDIA_IMAGES.beautyFashion,
  LOCAL_MEDIA_IMAGES.foodReel,
  LOCAL_MEDIA_IMAGES.viralSales,
  LOCAL_MEDIA_IMAGES.aiStory,
  LOCAL_MEDIA_IMAGES.motionDance,
  LOCAL_MEDIA_IMAGES.scifiCyber,
  LOCAL_MEDIA_IMAGES.horrorThriller,
  LOCAL_MEDIA_IMAGES.weddingRomance,
  LOCAL_MEDIA_IMAGES.fireExplosion,
  LOCAL_MEDIA_IMAGES.winterChristmas,
  LOCAL_MEDIA_IMAGES.retroVhs,
];

const CATEGORY_FILTER_DEFS: Record<
  FilterCategory,
  Array<{ name: string; css: string }>
> = {
  Trending: [
    { name: 'Teal & Orange', css: 'contrast(1.2) saturate(1.28) sepia(0.14)' },
    { name: 'Creator Pop', css: 'contrast(1.16) saturate(1.38) brightness(1.05)' },
    { name: 'Velvet Matte', css: 'contrast(1.14) saturate(0.92) brightness(0.97)' },
    { name: 'Hyper Vivid', css: 'saturate(1.52) contrast(1.12) brightness(1.04)' },
    { name: 'Golden Bloom', css: 'sepia(0.24) saturate(1.26) brightness(1.06)' },
    { name: 'Clean Vlog', css: 'brightness(1.08) contrast(1.08) saturate(1.14)' },
  ],
  Picks: [
    { name: 'Editor Choice', css: 'contrast(1.18) saturate(1.22) brightness(1.03)' },
    { name: 'Studio Pro', css: 'contrast(1.22) brightness(1.04) saturate(1.1)' },
    { name: 'Crisp Reel', css: 'contrast(1.25) saturate(1.18)' },
    { name: 'Warm Natural', css: 'sepia(0.16) brightness(1.05) saturate(1.12)' },
    { name: 'Arctic Clear', css: 'hue-rotate(-10deg) contrast(1.15) brightness(1.05)' },
    { name: 'Lush Tones', css: 'saturate(1.34) contrast(1.1)' },
  ],
  Christmas: [
    { name: 'Snowflake Glow', css: 'brightness(1.1) contrast(1.08) hue-rotate(-8deg)' },
    { name: 'Cozy Fireplace', css: 'sepia(0.32) saturate(1.28) brightness(1.04)' },
    { name: 'Winter Eve', css: 'contrast(1.18) saturate(0.9) hue-rotate(-16deg)' },
    { name: 'Holly Berry', css: 'saturate(1.42) contrast(1.14)' },
    { name: 'Frosted Pine', css: 'hue-rotate(12deg) contrast(1.12) saturate(1.15)' },
    { name: 'Candle Gold', css: 'sepia(0.38) contrast(1.12) brightness(1.06)' },
  ],
  Autumn: [
    { name: 'Maple Leaf', css: 'sepia(0.36) saturate(1.35) contrast(1.1)' },
    { name: 'Amber Harvest', css: 'sepia(0.45) contrast(1.14) brightness(0.98)' },
    { name: 'Rusty Timber', css: 'sepia(0.52) saturate(1.2) contrast(1.18)' },
    { name: 'Honey Tea', css: 'sepia(0.28) brightness(1.06) saturate(1.18)' },
    { name: 'Crisp October', css: 'contrast(1.16) sepia(0.22) saturate(1.24)' },
    { name: 'Warm Sweater', css: 'sepia(0.3) brightness(1.04) contrast(1.06)' },
  ],
  Vibe: [
    { name: 'Lo-Fi Dream', css: 'contrast(0.94) saturate(0.88) sepia(0.24) brightness(1.04)' },
    { name: 'Cyber Haze', css: 'hue-rotate(25deg) contrast(1.24) saturate(1.42)' },
    { name: 'Indie Fade', css: 'contrast(0.92) brightness(1.06) saturate(0.82)' },
    { name: 'Midnight Club', css: 'hue-rotate(-24deg) contrast(1.28) saturate(1.32)' },
    { name: 'Neon Soda', css: 'saturate(1.55) hue-rotate(12deg) contrast(1.16)' },
    { name: 'Soft Pastel', css: 'brightness(1.1) saturate(0.9) contrast(0.95)' },
  ],
  Food: [
    { name: 'Delicious Warm', css: 'saturate(1.42) sepia(0.14) brightness(1.06) contrast(1.08)' },
    { name: 'Fresh Salad', css: 'saturate(1.36) contrast(1.12) brightness(1.07)' },
    { name: 'Coffee Roast', css: 'sepia(0.34) contrast(1.22) brightness(0.96)' },
    { name: 'Bakery Glow', css: 'sepia(0.22) brightness(1.1) saturate(1.25)' },
    { name: 'Crispy Crunch', css: 'contrast(1.24) saturate(1.3) brightness(1.03)' },
    { name: 'Juicy Feast', css: 'saturate(1.5) contrast(1.14)' },
  ],
  Mono: [
    { name: 'Classic B&W', css: 'grayscale(1) contrast(1.18)' },
    { name: 'Noir Shadow', css: 'grayscale(1) contrast(1.48) brightness(0.9)' },
    { name: 'Silver Halide', css: 'grayscale(1) contrast(1.28) brightness(1.06)' },
    { name: 'Soft Charcoal', css: 'grayscale(1) contrast(0.95) brightness(1.05)' },
    { name: 'Newspaper Print', css: 'grayscale(1) contrast(1.6) brightness(0.96)' },
    { name: 'Platinum Ink', css: 'grayscale(0.88) contrast(1.22) sepia(0.08)' },
  ],
  Basic: [
    { name: 'Clean Bright', css: 'brightness(1.1) contrast(1.05)' },
    { name: 'Sharp Clear', css: 'contrast(1.14) saturate(1.08)' },
    { name: 'Soft Skin', css: 'brightness(1.07) contrast(0.96) saturate(1.06)' },
    { name: 'Daylight Boost', css: 'brightness(1.12) saturate(1.16)' },
    { name: 'Natural True', css: 'contrast(1.06) saturate(1.06)' },
    { name: 'Balanced Punch', css: 'contrast(1.18) brightness(1.02) saturate(1.12)' },
  ],
  Film: [
    { name: 'Kodak Gold 200', css: 'sepia(0.28) contrast(1.16) saturate(1.22)' },
    { name: 'CineStill 800T', css: 'hue-rotate(-14deg) contrast(1.24) saturate(1.18)' },
    { name: 'Fuji Velvia', css: 'saturate(1.42) contrast(1.2) brightness(0.98)' },
    { name: '35mm Grainy', css: 'sepia(0.2) contrast(1.18) brightness(0.97)' },
    { name: 'Anamorphic', css: 'contrast(1.28) saturate(0.92) sepia(0.1)' },
    { name: 'Blockbuster', css: 'contrast(1.32) hue-rotate(-8deg) saturate(1.15)' },
  ],
  Night: [
    { name: 'Neon Tokyo', css: 'hue-rotate(18deg) contrast(1.3) saturate(1.44) brightness(0.94)' },
    { name: 'Moonlight Blue', css: 'hue-rotate(-26deg) contrast(1.18) brightness(0.9)' },
    { name: 'Street Sodium', css: 'sepia(0.32) contrast(1.26) brightness(0.92)' },
    { name: 'Dark Knight', css: 'contrast(1.36) brightness(0.86) saturate(0.92)' },
    { name: 'Starlight Crisp', css: 'brightness(1.12) contrast(1.2) saturate(1.14)' },
    { name: 'Cyber Midnight', css: 'hue-rotate(-32deg) saturate(1.36) contrast(1.22)' },
  ],
  Scenery: [
    { name: 'Azure Coast', css: 'hue-rotate(-8deg) saturate(1.34) contrast(1.12) brightness(1.05)' },
    { name: 'Emerald Hills', css: 'hue-rotate(8deg) saturate(1.38) contrast(1.1)' },
    { name: 'Alpine Crisp', css: 'contrast(1.2) brightness(1.08) saturate(1.15)' },
    { name: 'Desert Mirage', css: 'sepia(0.34) saturate(1.28) contrast(1.14)' },
    { name: 'Canyon Sun', css: 'sepia(0.26) saturate(1.4) brightness(1.04)' },
    { name: 'Misty Valley', css: 'contrast(0.94) brightness(1.06) saturate(0.88)' },
  ],
  Portrait: [
    { name: 'Porcelain Glow', css: 'brightness(1.09) contrast(1.04) saturate(1.08)' },
    { name: 'Peach Blossom', css: 'sepia(0.14) brightness(1.08) saturate(1.16)' },
    { name: 'Editorial Cream', css: 'contrast(1.12) sepia(0.18) brightness(1.05)' },
    { name: 'Warm Skin', css: 'sepia(0.22) brightness(1.05) saturate(1.14)' },
    { name: 'Studio Keylight', css: 'contrast(1.16) brightness(1.08)' },
    { name: 'Bronze Tan', css: 'sepia(0.3) contrast(1.14) saturate(1.2)' },
  ],
  Horror: [
    { name: 'Blood Moon', css: 'contrast(1.44) saturate(1.32) hue-rotate(-22deg) brightness(0.84)' },
    { name: 'Toxic Crypt', css: 'hue-rotate(68deg) contrast(1.36) saturate(0.82) brightness(0.86)' },
    { name: 'Ashen Mist', css: 'grayscale(0.75) contrast(1.34) brightness(0.85)' },
    { name: 'Haunted Attic', css: 'sepia(0.42) contrast(1.42) brightness(0.8)' },
    { name: 'Cold Corpse', css: 'hue-rotate(-40deg) saturate(0.65) contrast(1.35) brightness(0.86)' },
    { name: 'Abyss Black', css: 'contrast(1.56) brightness(0.76) saturate(0.8)' },
  ],
  Love: [
    { name: 'Rose Petal', css: 'hue-rotate(-12deg) saturate(1.26) brightness(1.08)' },
    { name: 'Wedding Silk', css: 'brightness(1.12) contrast(0.96) sepia(0.14)' },
    { name: 'Sunset Kiss', css: 'sepia(0.26) saturate(1.34) brightness(1.05)' },
    { name: 'Champagne', css: 'sepia(0.22) brightness(1.1) contrast(1.04)' },
    { name: 'Blush Pink', css: 'hue-rotate(-18deg) brightness(1.08) saturate(1.22)' },
    { name: 'Sweetheart', css: 'saturate(1.3) brightness(1.07) contrast(1.06)' },
  ],
  Retro: [
    { name: '1988 VHS', css: 'sepia(0.38) contrast(1.16) saturate(0.88) hue-rotate(-6deg)' },
    { name: 'Polaroid 70s', css: 'sepia(0.46) contrast(1.08) brightness(1.04)' },
    { name: 'Disco Fade', css: 'hue-rotate(16deg) sepia(0.24) saturate(1.28)' },
    { name: 'Warm Cassette', css: 'sepia(0.54) contrast(1.12) brightness(0.96)' },
    { name: 'Arcade CRT', css: 'contrast(1.28) saturate(1.34) hue-rotate(8deg)' },
    { name: 'Sepia Memory', css: 'sepia(0.72) contrast(1.08) brightness(0.98)' },
  ],
};

export const PRO_FILTERS_CATALOG: ProFilterItem[] = FILTER_CATEGORIES.flatMap(
  (category, catIdx) =>
    CATEGORY_FILTER_DEFS[category].map((def, idx) => ({
      id: `flt-${category.toLowerCase()}-${idx + 1}`,
      name: def.name,
      category,
      thumbnail: THUMB_POOL[(catIdx * 3 + idx) % THUMB_POOL.length],
      cssFilter: def.css,
    }))
);

export const PRO_PRESETS_CATALOG: ProPresetItem[] = [
  {
    id: 'preset-cine-teal',
    name: 'Cinema Teal-Orange',
    desc: 'Film contrast + vignette + crisp highlight',
    thumbnail: GENERATED_IMAGES.travelVlog,
    proFilterId: 'flt-trending-1',
    proFilterCss: 'contrast(1.2) saturate(1.28) sepia(0.14)',
    effectsPatch: { adjustContrast: 14, adjustVignette: 28, adjustTemp: 8 },
  },
  {
    id: 'preset-viral-pop',
    name: 'Viral Reels HDR',
    desc: 'High clarity + vivid saturation + punch',
    thumbnail: GENERATED_IMAGES.viralSales,
    proFilterId: 'flt-trending-2',
    proFilterCss: 'contrast(1.16) saturate(1.38) brightness(1.05)',
    effectsPatch: { adjustSharpness: 45, adjustSaturation: 22, adjustColorCorrection: 35 },
  },
  {
    id: 'preset-beauty-glow',
    name: 'Soft Beauty Silk',
    desc: 'Warm skin tone + soft glow',
    thumbnail: GENERATED_IMAGES.beautyFashion,
    proFilterId: 'flt-portrait-1',
    proFilterCss: 'brightness(1.09) contrast(1.04) saturate(1.08)',
    effectsPatch: { adjustBrightness: 10, adjustTemp: 12, adjustPaletteTint: 'rose' },
  },
  {
    id: 'preset-noir-mono',
    name: 'Dramatic Noir B&W',
    desc: 'Deep monochrome + cinema vignette',
    thumbnail: LOCAL_MEDIA_IMAGES.horrorThriller,
    proFilterId: 'flt-mono-2',
    proFilterCss: 'grayscale(1) contrast(1.48) brightness(0.9)',
    effectsPatch: { adjustContrast: 24, adjustVignette: 45 },
  },
  {
    id: 'preset-retro-vhs',
    name: 'Retro Tape 1994',
    desc: 'Warm sepia fade + nostalgic tone',
    thumbnail: LOCAL_MEDIA_IMAGES.retroVhs,
    proFilterId: 'flt-retro-1',
    proFilterCss: 'sepia(0.38) contrast(1.16) saturate(0.88)',
    effectsPatch: { adjustTemp: 18, adjustVignette: 24, adjustPaletteTint: 'warm' },
  },
  {
    id: 'preset-cyber-night',
    name: 'Cyber Night Neon',
    desc: 'Cool neon shadows + vibrant cyan pop',
    thumbnail: LOCAL_MEDIA_IMAGES.scifiCyber,
    proFilterId: 'flt-night-1',
    proFilterCss: 'hue-rotate(18deg) contrast(1.3) saturate(1.44)',
    effectsPatch: { adjustPaletteTint: 'cool', adjustHslHue: 10, adjustContrast: 16 },
  },
];

// 40 Templates across Travel Vlogs, Daily Life, Product Ads, Beauty, Fashion (8 each = 40)
export const PRO_TEMPLATES_40: CatalogCardItem[] = [
  // Travel Vlogs (8)
  { id: 'tpl-tv-1', titleKey: 'travelVlogs', fallbackTitle: 'Golden Coast Roadtrip', subtitle: 'Beat-Synced Vlog', category: 'travel-vlogs', image: GENERATED_IMAGES.travelVlog, gradient: 'from-sky-950 to-black', durationSec: 16, defaultTopic: 'Coastal sunset highway adventure' },
  { id: 'tpl-tv-2', titleKey: 'travelVlogs', fallbackTitle: 'Mountain Summit Sunrise', subtitle: '4K Drone Transitions', category: 'travel-vlogs', image: GENERATED_IMAGES.aiStory, gradient: 'from-cyan-950 to-black', durationSec: 18, defaultTopic: 'Alpine peaks above the clouds' },
  { id: 'tpl-tv-3', titleKey: 'travelVlogs', fallbackTitle: 'Airport To Paradise', subtitle: 'Whip Pan Cuts', category: 'travel-vlogs', image: GENERATED_IMAGES.motionDance, gradient: 'from-blue-950 to-black', durationSec: 12, defaultTopic: 'Flight window to tropical beach transition' },
  { id: 'tpl-tv-4', titleKey: 'travelVlogs', fallbackTitle: 'Night Market Street Tour', subtitle: 'Food & Lights', category: 'travel-vlogs', image: GENERATED_IMAGES.foodReel, gradient: 'from-amber-950 to-black', durationSec: 15, defaultTopic: 'Bustling night street market reel' },
  { id: 'tpl-tv-5', titleKey: 'travelVlogs', fallbackTitle: 'Snowy Cabin Escape', subtitle: 'Winter Travel', category: 'travel-vlogs', image: LOCAL_MEDIA_IMAGES.winterChristmas, gradient: 'from-slate-900 to-black', durationSec: 14, defaultTopic: 'Cozy winter pine cabin getaway' },
  { id: 'tpl-tv-6', titleKey: 'travelVlogs', fallbackTitle: 'Island Hopping Reel', subtitle: 'Fast Montage', category: 'travel-vlogs', image: GENERATED_IMAGES.travelVlog, gradient: 'from-teal-950 to-black', durationSec: 15, defaultTopic: 'Turquoise lagoon speedboat montage' },
  { id: 'tpl-tv-7', titleKey: 'travelVlogs', fallbackTitle: 'City Train Timewarp', subtitle: 'Speed Ramp', category: 'travel-vlogs', image: LOCAL_MEDIA_IMAGES.scifiCyber, gradient: 'from-indigo-950 to-black', durationSec: 11, defaultTopic: 'Fast metro city commute hyperlapse' },
  { id: 'tpl-tv-8', titleKey: 'travelVlogs', fallbackTitle: 'Heritage Temple Walk', subtitle: 'Cinematic Story', category: 'travel-vlogs', image: LOCAL_MEDIA_IMAGES.retroVhs, gradient: 'from-orange-950 to-black', durationSec: 20, defaultTopic: 'Odisha Konark and Puri coastal heritage reel' },

  // Daily Life (8)
  { id: 'tpl-dl-1', titleKey: 'dailyLife', fallbackTitle: 'Morning Espresso Routine', subtitle: 'Cozy Aesthetic', category: 'daily-life', image: GENERATED_IMAGES.foodReel, gradient: 'from-stone-900 to-black', durationSec: 12, defaultTopic: 'Calm morning pour-over coffee aesthetic' },
  { id: 'tpl-dl-2', titleKey: 'dailyLife', fallbackTitle: 'Desk Setup Reset', subtitle: 'Satisfying Cuts', category: 'daily-life', image: LOCAL_MEDIA_IMAGES.scifiCyber, gradient: 'from-zinc-900 to-black', durationSec: 14, defaultTopic: 'Minimalist workspace glow-up timelapse' },
  { id: 'tpl-dl-3', titleKey: 'dailyLife', fallbackTitle: 'Weekend Brunch Diary', subtitle: 'Warm Vlog', category: 'daily-life', image: GENERATED_IMAGES.foodReel, gradient: 'from-amber-950 to-black', durationSec: 15, defaultTopic: 'Sunny weekend pancakes and iced latte' },
  { id: 'tpl-dl-4', titleKey: 'dailyLife', fallbackTitle: 'Gym & Fitness Check', subtitle: 'High Energy', category: 'daily-life', image: GENERATED_IMAGES.motionDance, gradient: 'from-emerald-950 to-black', durationSec: 13, defaultTopic: 'Morning run and strength training PR' },
  { id: 'tpl-dl-5', titleKey: 'dailyLife', fallbackTitle: 'Evening Walk & Sunset', subtitle: 'Chill Lo-Fi', category: 'daily-life', image: GENERATED_IMAGES.travelVlog, gradient: 'from-rose-950 to-black', durationSec: 16, defaultTopic: 'Golden hour park stroll reflections' },
  { id: 'tpl-dl-6', titleKey: 'dailyLife', fallbackTitle: 'Sunday Baking Session', subtitle: 'Recipe Story', category: 'daily-life', image: GENERATED_IMAGES.foodReel, gradient: 'from-orange-950 to-black', durationSec: 15, defaultTopic: 'Homemade sourdough bread from scratch' },
  { id: 'tpl-dl-7', titleKey: 'dailyLife', fallbackTitle: 'Pet Playtime Moments', subtitle: 'Cute Clips', category: 'daily-life', image: LOCAL_MEDIA_IMAGES.weddingRomance, gradient: 'from-yellow-950 to-black', durationSec: 12, defaultTopic: 'Funny puppy and cat daily highlights' },
  { id: 'tpl-dl-8', titleKey: 'dailyLife', fallbackTitle: 'Cozy Rainy Day Vlog', subtitle: 'Calm Mood', category: 'daily-life', image: LOCAL_MEDIA_IMAGES.winterChristmas, gradient: 'from-slate-950 to-black', durationSec: 17, defaultTopic: 'Monsoon rain window and tea book session' },

  // Product Ads (8)
  { id: 'tpl-pa-1', titleKey: 'productAds', fallbackTitle: 'Flash Sale 50% Hook', subtitle: 'High-ROAS Ad', category: 'product-ads', image: GENERATED_IMAGES.viralSales, gradient: 'from-emerald-950 to-black', durationSec: 12, toolTrigger: 'script-to-video', defaultTopic: 'Limited time flash offer product showcase' },
  { id: 'tpl-pa-2', titleKey: 'productAds', fallbackTitle: 'Unboxing Reveal Pro', subtitle: 'ASMR Package', category: 'product-ads', image: GENERATED_IMAGES.beautyFashion, gradient: 'from-zinc-900 to-black', durationSec: 15, defaultTopic: 'Satisfying box unboxing first impression reel' },
  { id: 'tpl-pa-3', titleKey: 'productAds', fallbackTitle: 'Before & After Demo', subtitle: 'Split Proof', category: 'product-ads', image: GENERATED_IMAGES.viralSales, gradient: 'from-cyan-950 to-black', durationSec: 14, defaultTopic: 'Real customer transformation results demo' },
  { id: 'tpl-pa-4', titleKey: 'productAds', fallbackTitle: 'Tech Gadget Showcase', subtitle: 'Sleek Studio', category: 'product-ads', image: LOCAL_MEDIA_IMAGES.scifiCyber, gradient: 'from-blue-950 to-black', durationSec: 16, defaultTopic: 'Smartwatch and earbuds close-up feature launch' },
  { id: 'tpl-pa-5', titleKey: 'productAds', fallbackTitle: 'Kitchen Appliance Promo', subtitle: '3-Step Benefit', category: 'product-ads', image: GENERATED_IMAGES.foodReel, gradient: 'from-amber-950 to-black', durationSec: 15, defaultTopic: '30-second smoothie blender everyday convenience' },
  { id: 'tpl-pa-6', titleKey: 'productAds', fallbackTitle: 'Sneaker Drop Hype', subtitle: 'Fast Zooms', category: 'product-ads', image: LOCAL_MEDIA_IMAGES.fireExplosion, gradient: 'from-red-950 to-black', durationSec: 11, defaultTopic: 'Limited edition streetwear sneaker commercial' },
  { id: 'tpl-pa-7', titleKey: 'productAds', fallbackTitle: 'Founder Brand Story', subtitle: 'Trust Builder', category: 'product-ads', image: GENERATED_IMAGES.aiStory, gradient: 'from-neutral-900 to-black', durationSec: 20, defaultTopic: 'Small business packing orders behind the scenes' },
  { id: 'tpl-pa-8', titleKey: 'productAds', fallbackTitle: 'Top 3 Reasons To Buy', subtitle: 'Viral UGC Ad', category: 'product-ads', image: GENERATED_IMAGES.viralSales, gradient: 'from-teal-950 to-black', durationSec: 15, defaultTopic: 'Creator UGC review top 3 product benefits' },

  // Beauty (8)
  { id: 'tpl-bt-1', titleKey: 'beauty', fallbackTitle: 'Glass Skin Ritual', subtitle: 'Glowing Macro', category: 'beauty', image: GENERATED_IMAGES.beautyFashion, gradient: 'from-rose-950 to-black', durationSec: 14, toolTrigger: 'retouch', defaultTopic: 'Hyaluronic serum dewy skin hydration guide' },
  { id: 'tpl-bt-2', titleKey: 'beauty', fallbackTitle: '10-Second Glam Transition', subtitle: 'Snap Cut', category: 'beauty', image: LOCAL_MEDIA_IMAGES.weddingRomance, gradient: 'from-pink-950 to-black', durationSec: 11, defaultTopic: 'Bare face to soft bridal glam makeup snap' },
  { id: 'tpl-bt-3', titleKey: 'beauty', fallbackTitle: 'Lip Tint Swatch Test', subtitle: 'Color Accuracy', category: 'beauty', image: GENERATED_IMAGES.beautyFashion, gradient: 'from-red-950 to-black', durationSec: 12, defaultTopic: 'Five velvet matte lipstick shade comparisons' },
  { id: 'tpl-bt-4', titleKey: 'beauty', fallbackTitle: 'Bridal Look Spotlight', subtitle: 'Festive Glow', category: 'beauty', image: LOCAL_MEDIA_IMAGES.weddingRomance, gradient: 'from-amber-950 to-black', durationSec: 16, defaultTopic: 'Shimmering golden eye and ethnic lehenga look' },
  { id: 'tpl-bt-5', titleKey: 'beauty', fallbackTitle: 'AM Skincare Checklist', subtitle: 'Clean Routine', category: 'beauty', image: GENERATED_IMAGES.viralSales, gradient: 'from-emerald-950 to-black', durationSec: 14, defaultTopic: 'Morning cleanser vitamin C and SPF routine' },
  { id: 'tpl-bt-6', titleKey: 'beauty', fallbackTitle: 'Hair Spa Silk Waves', subtitle: 'Slow-Mo Bounce', category: 'beauty', image: GENERATED_IMAGES.motionDance, gradient: 'from-purple-950 to-black', durationSec: 13, defaultTopic: 'Salon keratin smooth hair shine slow-motion' },
  { id: 'tpl-bt-7', titleKey: 'beauty', fallbackTitle: 'Perfume Luxury Pour', subtitle: 'Editorial Mist', category: 'beauty', image: GENERATED_IMAGES.beautyFashion, gradient: 'from-zinc-900 to-black', durationSec: 12, defaultTopic: 'Crystal fragrance bottle gold shimmer reel' },
  { id: 'tpl-bt-8', titleKey: 'beauty', fallbackTitle: 'Clean Girl Minimal', subtitle: 'Dewy Natural', category: 'beauty', image: GENERATED_IMAGES.aiStory, gradient: 'from-stone-900 to-black', durationSec: 15, defaultTopic: '5-minute everyday glossy blush and brows' },

  // Fashion (8)
  { id: 'tpl-fs-1', titleKey: 'fashion', fallbackTitle: 'OOTD Fit Check Spin', subtitle: 'Streetwear Reel', category: 'fashion', image: GENERATED_IMAGES.motionDance, gradient: 'from-slate-900 to-black', durationSec: 12, toolTrigger: 'ai-ultra-hd', defaultTopic: 'Oversized blazer and boots city crosswalk look' },
  { id: 'tpl-fs-2', titleKey: 'fashion', fallbackTitle: '1 Shirt 4 Ways', subtitle: 'Style Guide', category: 'fashion', image: GENERATED_IMAGES.beautyFashion, gradient: 'from-zinc-900 to-black', durationSec: 16, defaultTopic: 'Capsule wardrobe styling four versatile outfits' },
  { id: 'tpl-fs-3', titleKey: 'fashion', fallbackTitle: 'Festive Saree Draping', subtitle: 'Graceful Motion', category: 'fashion', image: LOCAL_MEDIA_IMAGES.weddingRomance, gradient: 'from-amber-950 to-black', durationSec: 15, defaultTopic: 'Handloom Sambalpuri silk saree festive transition' },
  { id: 'tpl-fs-4', titleKey: 'fashion', fallbackTitle: 'Autumn Coat Lookbook', subtitle: 'Editorial 4K', category: 'fashion', image: LOCAL_MEDIA_IMAGES.retroVhs, gradient: 'from-orange-950 to-black', durationSec: 14, defaultTopic: 'Trench coat and leather bag autumn runway reel' },
  { id: 'tpl-fs-5', titleKey: 'fashion', fallbackTitle: 'Runway Backstage Cut', subtitle: 'Strobe Flash', category: 'fashion', image: LOCAL_MEDIA_IMAGES.fireExplosion, gradient: 'from-neutral-950 to-black', durationSec: 11, defaultTopic: 'High fashion backstage camera flash montage' },
  { id: 'tpl-fs-6', titleKey: 'fashion', fallbackTitle: 'Eyewear & Watches', subtitle: 'Luxury Detail', category: 'fashion', image: GENERATED_IMAGES.viralSales, gradient: 'from-emerald-950 to-black', durationSec: 13, defaultTopic: 'Chronograph watch and sunglasses macro ad' },
  { id: 'tpl-fs-7', titleKey: 'fashion', fallbackTitle: 'Monochrome Suit Edit', subtitle: 'Sharp tailoring', category: 'fashion', image: LOCAL_MEDIA_IMAGES.horrorThriller, gradient: 'from-zinc-950 to-black', durationSec: 14, defaultTopic: 'All-black tailored suit elevator transition' },
  { id: 'tpl-fs-8', titleKey: 'fashion', fallbackTitle: 'Summer Linen Breeze', subtitle: 'Resort Vibes', category: 'fashion', image: GENERATED_IMAGES.travelVlog, gradient: 'from-sky-950 to-black', durationSec: 15, defaultTopic: 'Breezy coastal linen shirt and wide trousers' },
];

export interface TrendingSongMeta {
  id: string;
  title: string;
  artist: string;
  genre: string;
  durationSec: number;
  bpm: number;
  rootHz: number;
  mood: 'upbeat' | 'chill' | 'cinematic' | 'trap' | 'pop';
}

export interface SoundFxMeta {
  id: string;
  title: string;
  category: string;
  durationSec: number;
  kind: 'whoosh' | 'boom' | 'pop' | 'bell' | 'rise' | 'glitch' | 'click' | 'ding';
  pitchFactor: number;
}

const SONG_TITLES = [
  'Neon Drift', 'Sunset Horizon', 'Viral Beat Drop', 'Golden Hour Lo-Fi',
  'Mumbai Skyline', 'Cyber Pulse', 'Summer Bounce', 'velvet Lounge',
  'Ocean Breeze', 'Midnight Hustle', 'Future Trap 808', 'Dreamy Pastel',
  'Monsoon Rain Chill', 'Epic Trailer Brass', 'Happy Ukulele', 'Studio Groove',
  'Retro Arcade', 'Coffee Shop Jazz', 'Travel Diary', 'Luxury Runway',
  'Festival Spark', 'Chillhop Waves', 'Cinematic Strings', 'Energetic Sprint',
  'Diamond Glow', 'Bassline Rush', 'Morning Blossom', 'Starlight Synth',
  'Bollywood Fusion', 'Odia Folk Remix', 'Indie Acoustic', 'Tropical House',
  'Street Phonk', 'Royal Victory', 'Soft Piano Tears', 'Fast Reel Cut',
  'Urban Skate', 'Night Drive', 'Celebration Pop', 'Cosmic Horizon',
];

const SONG_MOODS: TrendingSongMeta['mood'][] = ['upbeat', 'chill', 'cinematic', 'trap', 'pop'];
const SONG_GENRES = ['Pop / Reel', 'Lo-Fi Chill', 'Cinematic', 'Trap Beat', 'Synthwave'];
const SONG_ARTISTS = ['Kora Beats', 'Sora Audio', 'Studio Nova', 'Drift Collective', 'Vibe Lab'];

export const TRENDING_SONGS_40: TrendingSongMeta[] = SONG_TITLES.map((title, idx) => ({
  id: `song-${idx + 1}`,
  title,
  artist: SONG_ARTISTS[idx % SONG_ARTISTS.length],
  genre: SONG_GENRES[idx % SONG_GENRES.length],
  durationSec: 10 + (idx % 5) * 4,
  bpm: 92 + ((idx * 7) % 48),
  rootHz: 185 + ((idx * 17) % 140),
  mood: SONG_MOODS[idx % SONG_MOODS.length],
}));

const SFX_DEFINITIONS: Array<{
  title: string;
  category: string;
  kind: SoundFxMeta['kind'];
  dur: number;
}> = [
  { title: 'Whoosh Fast', category: 'Transition', kind: 'whoosh', dur: 1 },
  { title: 'Sub Boom Impact', category: 'Impact', kind: 'boom', dur: 2 },
  { title: 'Bubble Pop', category: 'UI & Pop', kind: 'pop', dur: 1 },
  { title: 'Ding Notification', category: 'Alert', kind: 'ding', dur: 1 },
  { title: 'Church Bell', category: 'Bells', kind: 'bell', dur: 2 },
  { title: 'Whip Swoosh', category: 'Transition', kind: 'whoosh', dur: 1 },
  { title: 'Cinematic Riser', category: 'Tension', kind: 'rise', dur: 2 },
  { title: 'Glitch Static', category: 'Tech', kind: 'glitch', dur: 1 },
  { title: 'Camera Shutter Click', category: 'Photo', kind: 'click', dur: 1 },
  { title: 'Deep Bass Drop', category: 'Impact', kind: 'boom', dur: 2 },
  { title: 'Cash Register Cha-Ching', category: 'Money', kind: 'ding', dur: 1 },
  { title: 'Airy Breeze Whoosh', category: 'Transition', kind: 'whoosh', dur: 1 },
  { title: 'Cork Pop Fun', category: 'UI & Pop', kind: 'pop', dur: 1 },
  { title: 'Success Chime', category: 'Alert', kind: 'bell', dur: 2 },
  { title: 'Laser Zap', category: 'Sci-Fi', kind: 'glitch', dur: 1 },
  { title: 'Heavy Slam', category: 'Impact', kind: 'boom', dur: 2 },
  { title: 'Mouse Double Click', category: 'UI & Pop', kind: 'click', dur: 1 },
  { title: 'Tension Up Riser', category: 'Tension', kind: 'rise', dur: 2 },
  { title: 'Digital Glitch Cut', category: 'Tech', kind: 'glitch', dur: 1 },
  { title: 'Soft Wind Sweep', category: 'Transition', kind: 'whoosh', dur: 1 },
  { title: 'Sparkle Bell', category: 'Magic', kind: 'ding', dur: 1 },
  { title: 'Punch Hit', category: 'Action', kind: 'boom', dur: 2 },
  { title: 'Message Blip Pop', category: 'UI & Pop', kind: 'pop', dur: 1 },
  { title: 'Glass Tinkle', category: 'Bells', kind: 'bell', dur: 2 },
  { title: 'Typewriter Key', category: 'Photo', kind: 'click', dur: 1 },
  { title: 'Hyper Swoosh', category: 'Transition', kind: 'whoosh', dur: 1 },
  { title: 'Stinger Riser', category: 'Tension', kind: 'rise', dur: 2 },
  { title: 'VHS Tape Glitch', category: 'Tech', kind: 'glitch', dur: 1 },
  { title: 'Cartoon Boing Pop', category: 'Comedy', kind: 'pop', dur: 1 },
  { title: 'Thunder Rumble Boom', category: 'Impact', kind: 'boom', dur: 2 },
  { title: 'Doorbell Two-Tone', category: 'Alert', kind: 'bell', dur: 2 },
  { title: 'Correct Answer Ding', category: 'Alert', kind: 'ding', dur: 1 },
  { title: 'Flame Burst Whoosh', category: 'Action', kind: 'whoosh', dur: 1 },
  { title: 'UI Switch Snap', category: 'UI & Pop', kind: 'click', dur: 1 },
  { title: 'Warp Speed Riser', category: 'Sci-Fi', kind: 'rise', dur: 2 },
  { title: 'Cyber Sparks', category: 'Tech', kind: 'glitch', dur: 1 },
  { title: 'Water Drop Plop', category: 'Nature', kind: 'pop', dur: 1 },
  { title: 'Trailer Hit BOOM', category: 'Impact', kind: 'boom', dur: 2 },
  { title: 'Magic Wand Chime', category: 'Magic', kind: 'bell', dur: 2 },
  { title: 'Slide Swish', category: 'Transition', kind: 'whoosh', dur: 1 },
];

export const SOUND_FX_40: SoundFxMeta[] = SFX_DEFINITIONS.map((def, idx) => ({
  id: `sfx-${idx + 1}`,
  title: def.title,
  category: def.category,
  durationSec: def.dur,
  kind: def.kind,
  pitchFactor: 0.78 + ((idx % 7) * 0.08),
}));
