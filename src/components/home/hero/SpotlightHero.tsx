import { getTranslations } from 'next-intl/server';
import { PRODUCTS } from '@/data/products';
import { getProducts } from '@/lib/catalog';
import { getCatalogText } from '@/lib/catalog/text';
import { HERO_ITEMS } from './hero-items';
import { SpotlightStage, type HeroSlide } from './SpotlightStage';

/**
 * Server part of the hero: resolves products and texts, then hands plain data to the animated stage.
 * All five slides always show: the photo lives in public/hero, and when the product is not (or no
 * longer) in the database its built-in details (src/data/products.ts) give the name and specs.
 */
export async function SpotlightHero() {
  const [t, common, catalog, products] = await Promise.all([
    getTranslations('Hero'),
    getTranslations('Common'),
    getCatalogText(),
    getProducts(),
  ]);

  const calloutText = t.raw('callouts') as Record<string, Record<string, { title: string; text: string }>>;

  const slides: HeroSlide[] = HERO_ITEMS.flatMap((item) => {
    const live = products.find((p) => p.slug === item.slug);
    const product = live ?? PRODUCTS.find((p) => p.slug === item.slug);
    if (!product) return [];
    return [
      {
        slug: product.slug,
        code: product.code,
        name: catalog.productName(product),
        category: item.category,
        image: item.image,
        model: item.model,
        categoryName: catalog.categoryName(item.category),
        spec: catalog.summary(product),
        live: Boolean(live),
        callouts: item.callouts.map((c) => ({ ...c, ...calloutText[item.slug][c.key] })),
        ...(item.inner !== undefined ? { inner: item.inner } : {}),
      },
    ];
  });

  return (
    <SpotlightStage
      slides={slides}
      text={{
        introTop: t('introTop'),
        introFacts: t.raw('introFacts') as string[],
        eyebrow: t('eyebrow'),
        titleA: t('titleA'),
        titleB: t('titleB'),
        copy: t('copy'),
        viewCollection: common('viewCollection'),
        requestSample: common('requestSample'),
        scroll: common('scroll'),
      }}
    />
  );
}
