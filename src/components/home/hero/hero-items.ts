/**
 * Products shown in the Spotlight hero, in order: one per main category, so the thumbnails under
 * the product name double as category links (BJJ gis, judo uniforms, nogi, belts, key chains).
 * Each callout points at a real spot on the photo: x, y are fractions of the square product
 * photo (0,0 = top-left), measured on the 1500×1500 originals. `side` is where the label sits.
 * Callout texts live in messages → Hero.callouts.<slug>.<key>.
 */
export type CalloutSide = 'L' | 'R';

export interface HeroItem {
  slug: 'si-jju-1001' | 'si-ju-1005' | 'si-ms-1001' | 'jjb-101-sti-01' | 'si-kc-1001';
  callouts: { key: string; side: CalloutSide; x: number; y: number }[];
  /** Gap between the photo edge and the product, as a share of the photo width (default 0.24). Wide products need less. */
  inner?: number;
  /**
   * Hero-only photo on a pure white square (public/hero), for products whose own photo has a
   * background or is not square. Made from the product photo with the background removed.
   */
  image?: string;
}

export const HERO_ITEMS: HeroItem[] = [
  {
    slug: 'si-jju-1001',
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
    image: '/hero/hero-belts-v2.webp', // ten belt colours side by side (studio photo, white background)
    inner: 0.04, // the belts fill almost the whole photo width
    callouts: [
      { key: 'colours', side: 'L', x: 0.045, y: 0.39 }, // top of the black belt
      { key: 'label', side: 'L', x: 0.266, y: 0.774 }, // woven SPOTEX label
      { key: 'stitch', side: 'R', x: 0.649, y: 0.508 }, // stitched rows on the blue belt
      { key: 'sizes', side: 'R', x: 0.955, y: 0.817 }, // size tag on the green belt
    ],
  },
  {
    slug: 'si-kc-1001',
    image: '/hero/hero-key-chains.webp', // ten key chains (studio photo, white background)
    inner: 0.04,
    callouts: [
      { key: 'ring', side: 'L', x: 0.085, y: 0.23 }, // split ring, first key chain
      { key: 'patch', side: 'L', x: 0.155, y: 0.4 }, // woven logo patch
      { key: 'colours', side: 'R', x: 0.8, y: 0.35 }, // orange key chain
      { key: 'gift', side: 'R', x: 0.87, y: 0.69 }, // yellow key chain
    ],
  },
];
