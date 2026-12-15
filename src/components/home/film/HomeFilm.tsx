import { getTranslations } from 'next-intl/server';
import { getCategories, getCategoryRecords, getProducts } from '@/lib/catalog';
import { getCatalogText } from '@/lib/catalog/text';
import type { Product } from '@/lib/catalog/types';
import type { QuickViewProduct } from '@/components/catalog/ProductQuickView';
import { buildExportMap } from './export-map';
import { FilmStage, type FilmProduct } from './FilmStage';
import { getSite } from '@/lib/site';

/**
 * Line-up: one card per category that is switched on in admin → Categories (menu order, at most
 * LINEUP_MAX), so a new category shows up here at once and the home page never shows a range we
 * don't sell. Photo: preferred product below, else the category cover, else its first featured (or
 * first) product; a category with none of these gets a plain name card. The BJJ gi (MAIN) stands in
 * the middle: it travels through the film.
 */
const LINEUP_MAX = 5;
const LINEUP_PHOTO: Record<string, string> = {
  'judo-uniforms': 'si-ju-1003',
  'nogi-products': 'si-ms-1001',
  belts: 'jjb-101-sti-01',
};
const MAIN = 'si-jju-1001';
/** How many products turn on the collection ring; taken one per category in turn, so every category is in it. */
const RING_SIZE = 12;
const BELTS = ['jjb-101-sti-01', 'jjb-101-sti-02', 'jjb-101-sti-03', 'jjb-101-sti-04'];
const BELTS_CATEGORY = 'belts';

/** Server part of the home film: picks the products and builds the map, then renders the animated stage. */
export async function HomeFilm() {
  const [products, text, categories, records, t] = await Promise.all([
    getProducts(),
    getCatalogText(),
    getCategories(),
    getCategoryRecords(),
    getTranslations('Film'),
  ]);
  const site = await getSite();
  /** Short line under each card and a one-line note, by category slug (Film.uniforms.facts / notes). */
  const facts = t.raw('uniforms.facts' as Parameters<typeof t.raw>[0]) as Record<string, string>;
  const notes = t.raw('uniforms.notes' as Parameters<typeof t.raw>[0]) as Record<string, string>;
  /** Categories added in the admin have no note yet: first sentence of their description, kept short. */
  const shortNote = (slug: string) => {
    if (notes[slug]) return notes[slug];
    const first = text.categoryIntro(slug).split(/(?<=[.!?])\s/)[0] ?? '';
    return first.length > 90 ? `${first.slice(0, 87).replace(/\s+\S*$/, '')}…` : first;
  };
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const toFilm = (p: Product): FilmProduct => ({
    slug: p.slug,
    code: p.code,
    name: text.productName(p),
    category: p.category,
    image: p.images[0],
  });
  const toQuickView = (p: Product): QuickViewProduct => ({
    slug: p.slug,
    code: p.code,
    name: text.productName(p),
    category: p.category,
    categoryName: text.categoryName(p.category),
    images: p.images,
    specs: p.specs.map((spec) => ({ label: text.specLabel(spec), value: text.specValue(spec) })),
  });
  // round-robin over the categories (menu order): 1st of each, then 2nd of each … until the ring is full
  const byCategory = categories.map((c) => products.filter((p) => p.category === c.slug));
  const ring: Product[] = [];
  for (let round = 0; ring.length < RING_SIZE && byCategory.some((list) => list.length > round); round++)
    for (const list of byCategory) if (list[round] && ring.length < RING_SIZE) ring.push(list[round]);
  // A product picked here may be deleted or hidden in the admin: then use another live one instead of
  // breaking the home page (same category for the line-up, any belt for the belts scene).
  const mainProduct = bySlug.get(MAIN) ?? products.find((p) => p.category === 'bjj-gis') ?? products[0];
  const card = (slug: string, cover: string, main = false) => {
    const items = products.filter((p) => p.category === slug);
    const preferred = bySlug.get(LINEUP_PHOTO[slug]);
    const image = main
      ? (mainProduct?.images[0] ?? '')
      : preferred?.category === slug
        ? preferred.images[0]
        : cover || ((items.find((x) => x.featured) ?? items[0])?.images[0] ?? '');
    return { category: slug, name: text.categoryName(slug), fact: facts[slug] ?? '', note: shortNote(slug), image, empty: items.length === 0, main };
  };
  // switched-on categories in menu order (a new one appears at once); the main gi's category goes in the middle
  const mainCategory = mainProduct?.category;
  const shown = records.filter((r) => r.visible);
  // cover with the built-in photo as last resort, so a category without products still has a picture
  const coverOf = (slug: string, own: string) => categories.find((c) => c.slug === slug)?.cover ?? own;
  const others = shown.filter((r) => r.slug !== mainCategory).slice(0, mainCategory ? LINEUP_MAX - 1 : LINEUP_MAX).map((r) => card(r.slug, coverOf(r.slug, r.cover)));
  const half = Math.ceil(others.length / 2);
  const mainRecord = shown.find((r) => r.slug === mainCategory);
  const lineup = mainRecord ? [...others.slice(0, half), card(mainRecord.slug, mainRecord.cover, true), ...others.slice(half)] : others;
  const beltPicks = BELTS.map((slug) => bySlug.get(slug)).filter((p): p is Product => Boolean(p));
  for (const p of products) {
    if (beltPicks.length >= BELTS.length) break;
    if (p.category === BELTS_CATEGORY && !beltPicks.includes(p)) beltPicks.push(p);
  }
  if (!mainProduct) return null;
  return (
    <FilmStage
      data={{
        actorImage: mainProduct.images[0],
        lineup,
        ring: ring.map(toQuickView),
        belts: beltPicks.map(toFilm),
        map: buildExportMap(),
        stats: { staff: site.stats.staff, clients: site.stats.clients, since: site.foundedYear },
      }}
    />
  );
}
