import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { CertificateGallery } from '@/components/factory/CertificateGallery';
import { ContactActions } from '@/components/ui/ContactActions';
import { Link } from '@/i18n/navigation';
import { initLocale, type LocaleParams } from '@/i18n/server';
import { getCategories } from '@/lib/catalog';
import { getCatalogText } from '@/lib/catalog/text';
import { localeAlternates } from '@/lib/seo';
import { getSite } from '@/lib/site';

/** The nine departments grouped into the four phases of production. */
const PHASES = [
  ['design', 'pattern'],
  ['fabric', 'dyeing'],
  ['cutting', 'printing', 'stitching'],
  ['inspection', 'packing'],
] as const;

/** Certificate scans in /public/certificates, in the same order as FactoryPage.certs in the messages. */
const CERTIFICATES = [
  { src: '/certificates/iso-9001-2015.jpg', group: 'quality' },
  { src: '/certificates/iso-9001-2008-2017.jpg', group: 'quality' },
  { src: '/certificates/iso-9001-2008-2016.jpg', group: 'quality' },
  { src: '/certificates/qms-training-2014.jpg', group: 'quality' },
  { src: '/certificates/pakistan-ju-jitsu-federation.jpg', group: 'sport' },
  { src: '/certificates/punjab-ju-jitsu-association.jpg', group: 'sport' },
  { src: '/certificates/punjab-judo-association.jpg', group: 'sport' },
] as const;

export async function generateMetadata({ params }: LocaleParams) {
  const locale = initLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'FactoryPage' });
  return { title: t('metaTitle'), description: t('metaDescription'), alternates: localeAlternates(locale, '/factory') };
}

export default async function FactoryPage({ params }: LocaleParams) {
  initLocale((await params).locale);
  const site = await getSite();
  const [t, dept, nav, text, categories] = await Promise.all([
    getTranslations('FactoryPage'),
    getTranslations('Departments'),
    getTranslations('Nav'),
    getCatalogText(),
    getCategories(),
  ]);
  const csr = t.raw('csr') as string[];
  const phases = t.raw('phases') as { title: string; text: string }[];
  const qualityPoints = t.raw('qualityPoints') as string[];
  const certs = t.raw('certs') as { title: string; issuer: string; note: string }[];

  const stats = [
    { value: String(site.foundedYear), label: t('stats.since') },
    { value: String(site.stats.departments), label: t('stats.departments') },
    { value: `${site.stats.staff}+`, label: t('stats.staff') },
    { value: 'ISO', label: t('stats.iso'), href: '#certificates' },
  ];

  return (
    <>
      {/* opening with the key numbers */}
      <section className="pt-[78px] pb-6 md:pt-[104px]">
        <div className="container-page">
          <nav aria-label="Breadcrumb" className="text-[11px] font-bold tracking-[0.16em] uppercase">
            <ol className="flex items-center gap-2 text-ink/50">
              <li>
                <Link href="/" className="hover:text-brand">
                  {nav('home')}
                </Link>
              </li>
              <li aria-hidden className="text-brand">/</li>
              <li className="text-ink">{nav('factory')}</li>
            </ol>
          </nav>
          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p className="eyebrow">{t('eyebrow')}</p>
              <h1 className="display mt-3 text-[clamp(34px,4.4vw,64px)] leading-[0.92] text-ink">
                {t('titleA')}
                <br />
                <span className="text-brand">{t('titleB')}</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed">{t('intro')}</p>
            </div>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border-[1.5px] border-ink bg-ink/10">
              {stats.map((s) => (
                <div key={s.label} className="group relative flex min-w-0 flex-col-reverse bg-white p-4 sm:p-5">
                  <dt className="mt-1 text-[11px] font-bold tracking-[0.16em] text-ink/85 uppercase">
                    {s.href ? (
                      // the link stretches over the whole tile
                      <a href={s.href} className="after:absolute after:inset-0 group-hover:text-brand">
                        {s.label} <span aria-hidden className="text-brand">↓</span>
                      </a>
                    ) : (
                      s.label
                    )}
                  </dt>
                  <dd className="display text-[clamp(30px,3.2vw,46px)] leading-none text-ink group-has-[a]:group-hover:text-brand">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* production in four phases */}
      <section className="container-page py-12 max-md:py-9 md:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow">{t('phasesEyebrow')}</p>
          <h2 className="display mt-3 text-[clamp(28px,3.4vw,46px)] text-ink">{t('phasesTitle')}</h2>
        </div>
        <ol className="m-rail mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4" data-lenis-prevent-horizontal>
          {PHASES.map((keys, p) => (
            <li key={p} className="flex flex-col overflow-hidden rounded-[20px] border-[1.5px] border-ink bg-white">
              {/* phase heading, set apart from the departments by a red rule */}
              <div className="border-b-2 border-brand bg-soft px-5 pt-5 pb-4">
                <h3 className="display text-[28px] leading-none text-ink">{phases[p].title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink">{phases[p].text}</p>
              </div>
              <ul className="flex-1 divide-y divide-ink/10 pt-1">
                {keys.map((key) => (
                  <li key={key}>
                    <Link
                      href={{ pathname: '/factory/[department]', params: { department: key } }}
                      className="group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-soft"
                    >
                      <span className="min-w-0 flex-1">
                        {/* department names stand out in red without hovering */}
                        <span className="block text-[15px] font-bold text-brand">{dept(`${key}.name`)}</span>
                        <span className="mt-1 block text-[13.5px] leading-relaxed font-medium text-ink">{dept(`${key}.text`)}</span>
                      </span>
                      <span
                        aria-hidden
                        className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full bg-brand/10 text-[13px] text-brand transition-colors group-hover:bg-brand group-hover:text-white"
                      >
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* certificates */}
      <section id="certificates" className="scroll-mt-24 border-t border-ink/10 py-12 max-md:py-9 md:py-14">
        <div className="container-page">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <div>
              <p className="eyebrow">{t('certsEyebrow')}</p>
              <h2 className="display mt-3 text-[clamp(28px,3.4vw,46px)] leading-[0.95] text-ink">{t('certsTitle')}</h2>
              <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed">{t('certsText')}</p>
            </div>
            <div className="flex gap-3 rounded-[18px] border-[1.5px] border-ink bg-white p-4">
              <span className="display grid h-11 w-11 flex-none place-items-center rounded-full bg-brand text-base text-white">FBR</span>
              <div>
                <p className="text-sm font-bold text-ink">{t('fbrTitle')}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink/85">{t('fbrText')}</p>
              </div>
            </div>
          </div>
          <CertificateGallery
            items={CERTIFICATES.map((c, i) => ({ ...c, ...certs[i] }))}
            labels={{
              quality: t('certsQuality'),
              sport: t('certsSport'),
              view: t('certsView'),
              close: t('certsClose'),
              prev: t('previous'),
              next: t('next'),
            }}
          />
        </div>
      </section>

      {/* what comes off the line */}
      <section className="bg-soft py-12 max-md:py-9 md:py-14">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-[clamp(28px,3.2vw,44px)] text-ink">{t('makeTitle')}</h2>
            <Link href="/products" className="text-xs font-bold tracking-[0.14em] text-brand uppercase hover:underline">
              {nav('products')} →
            </Link>
          </div>
          <div className="m-rail mt-6 grid grid-cols-2 gap-3 [--rail:40%] sm:grid-cols-3 lg:grid-cols-5" data-lenis-prevent-horizontal>
            {categories.slice(0, 5).map((c) => (
              <Link
                key={c.slug}
                href={{ pathname: '/products/[category]', params: { category: c.slug } }}
                className="group overflow-hidden rounded-[18px] border-[1.5px] border-ink bg-white"
              >
                <span className="relative block aspect-square bg-soft">
                  {c.cover && (
                    <Image src={c.cover} alt="" fill sizes="(min-width: 1024px) 18vw, 45vw" className="photo-multiply object-contain p-3 transition-transform duration-500 group-hover:scale-[1.05]" />
                  )}
                </span>
                <span className="block px-3 py-2.5 text-[13px] font-bold text-ink">{text.categoryName(c.slug)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* quality */}
      <section className="container-page grid grid-cols-1 gap-8 py-12 max-md:py-9 md:py-14 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div>
          <p className="eyebrow">{t('qualityEyebrow')}</p>
          <h2 className="display mt-3 text-[clamp(28px,3.4vw,46px)] text-ink">{t('qualityTitle')}</h2>
          <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed">{t('quality')}</p>
          <ul className="mt-5 space-y-2.5">
            {qualityPoints.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5 text-[14px] font-semibold text-ink">
                <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-brand text-white">
                  <svg viewBox="0 0 16 16" aria-hidden className="h-2.5 w-2.5 fill-none stroke-current stroke-[2.6]">
                    <path d="m3 8.5 3 3 7-7" />
                  </svg>
                </span>
                {pt}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[22px] bg-ink p-6 text-white md:p-8 lg:max-w-none">
          <p className="text-[11px] font-bold tracking-[0.22em] text-brand uppercase">{t('certified')}</p>
          <p className="display mt-3 text-[clamp(52px,5.4vw,80px)] leading-[0.85]">
            ISO
            <br />
            9001
          </p>
          <p className="display text-2xl text-white/60">:2015</p>
          <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-white/70">{t('isoText')}</p>
          <span aria-hidden className="absolute -right-16 -bottom-16 h-64 w-64 rounded-full border-[28px] border-white/[0.05]" />
        </div>
      </section>

      {/* responsibility */}
      <section className="bg-ink py-12 text-white max-md:py-9 md:py-14">
        <div className="container-page">
          <p className="eyebrow">{t('csrEyebrow')}</p>
          <h2 className="display mt-3 text-[clamp(28px,3.4vw,46px)]">{t('csrTitle')}</h2>
          <ul className="m-list m-list-dark mt-7 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
            {csr.map((item) => (
              <li key={item} className="flex gap-3 rounded-[18px] border border-white/15 p-5">
                <span aria-hidden className="mt-2 h-2 w-2 flex-none rotate-45 bg-brand" />
                <p className="text-[14px] leading-relaxed text-white/85">{item}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* next step */}
      <section className="container-page flex flex-col items-start justify-between gap-5 py-10 md:flex-row md:items-end md:py-12">
        <div>
          <h2 className="display text-[clamp(28px,3.4vw,48px)] leading-[0.95] text-ink">{t('ctaTitle')}</h2>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink/85">{t('ctaText')}</p>
        </div>
        <ContactActions />
      </section>
    </>
  );
}
