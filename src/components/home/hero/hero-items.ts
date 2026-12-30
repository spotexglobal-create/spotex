/**
 * Products shown in the Spotlight hero, in order: one per main category, so the thumbnails under
 * the product name double as category links (BJJ gis, judo uniforms, nogi, belts, key chains).
 * Each callout points at a real spot on the photo: x, y are fractions of the square product
 * photo (0,0 = top-left), measured on the 1500×1500 originals. `side` is where the label sits.
 * Callout texts live in messages → Hero.callouts.<slug>.<key>.
 */
import type { CategorySlug } from '@/lib/catalog/types';
import type { TurnModel } from './turntable';

export type CalloutSide = 'L' | 'R';

export interface HeroItem {
  slug: 'si-jju-1001' | 'si-ju-1005' | 'si-ms-1001' | 'jjb-101-sti-01' | 'si-kc-1001';
  /** The slide's category: the thumbnail and the product open it. */
  category: CategorySlug;
  callouts: { key: string; side: CalloutSide; x: number; y: number }[];
  /** Gap between the photo edge and the product, as a share of the photo width (default 0.24). Wide products need less. */
  inner?: number;
  /**
   * Hero photo on a pure white square, kept in public/hero so the slide never depends on the
   * database: all five slides stay on the homepage even when their products are deleted in admin.
   */
  image: string;
  /** Phones: cut-out photos (1024 px, transparent) for the turning product. */
  model: TurnModel;
}

export const HERO_ITEMS: HeroItem[] = [
  {
    slug: 'si-jju-1001',
    category: 'bjj-gis',
    image: '/hero/hero-bjj.webp',
    model: { front: '/hero/turn/bjj.webp' },
    callouts: [
      { key: 'label', side: 'R', x: 0.51, y: 0.05 }, // woven label at the back of the collar
      { key: 'weave', side: 'L', x: 0.31, y: 0.34 }, // sleeve fabric
      { key: 'logo', side: 'R', x: 0.58, y: 0.47 }, // SPOTEX chest embroidery
      { key: 'pants', side: 'R', x: 0.54, y: 0.66 }, // ripstop pants
      { key: 'belt', side: 'L', x: 0.41, y: 0.41 }, // belt (left side of the knot)
    ],
  },
  {
    slug: 'si-ju-1005',
    category: 'judo-uniforms',
    image: '/hero/hero-judo.webp',
    model: { front: '/hero/turn/judo.webp' },
    callouts: [
      { key: 'dye', side: 'R', x: 0.55, y: 0.2 }, // lapel / jacket colour
      { key: 'weight', side: 'L', x: 0.3, y: 0.31 }, // wide judo sleeve
      { key: 'belt', side: 'R', x: 0.6, y: 0.34 }, // white belt
      { key: 'range', side: 'L', x: 0.38, y: 0.45 }, // jacket skirt
      { key: 'pants', side: 'R', x: 0.53, y: 0.7 }, // drill pants
    ],
  },
  {
    slug: 'si-ms-1001',
    category: 'nogi-products',
    image: '/hero/hero-nogi.webp',
    model: { front: '/hero/turn/nogi.webp' },
    inner: 0.06, // the shorts fill almost the whole photo width
    callouts: [
      { key: 'waist', side: 'R', x: 0.49, y: 0.15 }, // logo on the waistband
      { key: 'print', side: 'L', x: 0.22, y: 0.58 }, // big side print
      { key: 'fabric', side: 'R', x: 0.66, y: 0.7 }, // stripes / fabric
      { key: 'team', side: 'R', x: 0.74, y: 0.8 }, // red leg panel
    ],
  },
  {
    slug: 'jjb-101-sti-01',
    category: 'belts',
    image: '/hero/hero-belts-v5.webp', // ten belt colours side by side (client studio photo)
    model: { front: '/hero/turn/belts.webp' },
    inner: 0, // the belts fill the whole photo width
    callouts: [
      { key: 'colours', side: 'L', x: 0.06, y: 0.28 }, // top of the black belt
      { key: 'label', side: 'L', x: 0.24, y: 0.57 }, // woven SPOTEX label on the purple belt
      { key: 'stitch', side: 'R', x: 0.77, y: 0.36 }, // stitched rows on the orange belt
      { key: 'sizes', side: 'R', x: 0.955, y: 0.66 }, // A2 size on the brown belt
    ],
  },
  {
    slug: 'si-kc-1001',
    category: 'key-chains',
    image: '/hero/hero-key-chains-v3.webp', // ten key chains (client studio photo)
    model: { front: '/hero/turn/key-chains.webp' },
    inner: 0, // the key chains fill the whole photo width
    callouts: [
      { key: 'ring', side: 'L', x: 0.159, y: 0.214 }, // split ring, first key chain
      { key: 'patch', side: 'L', x: 0.193, y: 0.398 }, // woven logo patch on the purple one
      { key: 'colours', side: 'R', x: 0.813, y: 0.319 }, // orange key chain
      { key: 'gift', side: 'R', x: 0.813, y: 0.739 }, // yellow key chain
    ],
  },
];
