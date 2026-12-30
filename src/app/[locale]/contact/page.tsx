import { getTranslations } from 'next-intl/server';
import { CatalogHero } from '@/components/catalog/CatalogHero';
import { SocialLinks } from '@/components/layout/SocialLinks';
import { whatsappLink } from '@/config/site';
import { initLocale, type LocaleParams } from '@/i18n/server';
import { getCategories } from '@/lib/catalog';
import { getCatalogText } from '@/lib/catalog/text';
import { localeAlternates } from '@/lib/seo';
import { ContactForms } from './ContactForms';
import { getSite } from '@/lib/site';

export async function generateMetadata({ params }: LocaleParams) {
  const locale = initLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'ContactPage' });
  return { title: t('metaTitle'), description: t('metaDescription'), alternates: localeAlternates(locale, '/contact') };
}

type Props = LocaleParams & { searchParams: Promise<{ product?: string; sample?: string }> };

export default async function ContactPage({ params, searchParams }: Props) {
  initLocale((await params).locale);
  const site = await getSite();
  const [{ product, sample }, t, nav, text, categories] = await Promise.all([
    searchParams,
    getTranslations('ContactPage'),
    getTranslations('Nav'),
    getCatalogText(),
    getCategories(),
  ]);

  const cards = [
    {
      label: t('whatsapp'),
      value: `+${site.whatsapp.replace(/^(\d{2})(\d{3})(\d+)/, '$1 $2 $3')}`,
      href: whatsappLink(undefined, site.whatsapp),
      external: true,
      icon: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z',
    },
    { label: t('email'), value: site.email, href: `mailto:${site.email}`, icon: 'M3 6h18v12H3zM3 6l9 7 9-7' },
    { label: t('phone'), value: site.phone, href: `tel:${site.phone.replace(/\s/g, '')}`, icon: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z' },
  ];

  return (
    <>
      <CatalogHero crumbs={[{ label: nav('home'), href: '/' }, { label: nav('contact') }]} title={`${t('titleA')} ${t('titleB')}`} intro={t('intro')} actions={false} />

      <section className="container-page grid grid-cols-1 gap-6 pb-14 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-8">
        {/* phones: the three direct ways first, as one row of buttons */}
        <div className="grid grid-cols-3 gap-2.5 lg:hidden">
          {cards.map((c) => (
            <a
              key={c.label}
              href={c.href}
              {...(c.external && { target: '_blank', rel: 'noopener noreferrer' })}
              className="flex min-w-0 flex-col items-center gap-2 rounded-[18px] border-[1.5px] border-ink/20 bg-white px-1 py-3 active:bg-soft"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-white">
                <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-none stroke-current stroke-2" strokeLinejoin="round">
                  <path d={c.icon} />
                </svg>
              </span>
              <span className="max-w-full truncate text-[12px] font-bold text-ink">{c.label}</span>
            </a>
          ))}
        </div>
        <ContactForms categories={categories.map((c) => text.categoryName(c.slug))} product={product?.slice(0, 60)} sample={sample === '1'} whatsapp={site.whatsapp} />

        <aside className="space-y-3 lg:sticky lg:top-24">
          {cards.map((c) => (
            <a
              key={c.label}
              href={c.href}
              {...(c.external && { target: '_blank', rel: 'noopener noreferrer' })}
              className="group flex items-center gap-3 max-lg:hidden rounded-[18px] border-[1.5px] border-ink bg-white p-3.5 transition-colors hover:bg-soft"
            >
              <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-brand text-white">
                <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-none stroke-current stroke-2" strokeLinejoin="round">
                  <path d={c.icon} />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-bold tracking-[0.16em] text-ink uppercase">{c.label}</span>
                <span className="block truncate text-[14.5px] font-semibold text-ink group-hover:text-brand">{c.value}</span>
              </span>
            </a>
          ))}
          <div className="rounded-[18px] border-[1.5px] border-ink bg-soft p-4">
            <p className="text-[11px] font-bold tracking-[0.16em] text-ink uppercase">{t('address')}</p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink">
              {site.address.street}
              <br />
              {site.address.city} {site.address.postalCode}, {site.address.country}
            </p>
            <p className="mt-3 border-t border-ink/10 pt-3 text-[13px] leading-relaxed text-ink/85">{t('hours')}</p>
          </div>
          {Object.keys(site.social).length > 0 && (
            <div className="rounded-[18px] border-[1.5px] border-ink bg-white p-4">
              <p className="text-[11px] font-bold tracking-[0.16em] text-ink uppercase">{t('follow')}</p>
              <SocialLinks social={site.social} light className="mt-3" />
            </div>
          )}
        </aside>
      </section>
    </>
  );
}
