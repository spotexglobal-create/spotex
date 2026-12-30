import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { SITE, whatsappLink } from '@/config/site';
import { getPost, getPosts } from '@/lib/blog';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { initLocale, type LocaleParams } from '@/i18n/server';
import { localeAlternates } from '@/lib/seo';
import { getSite } from '@/lib/site';

type Props = LocaleParams<{ slug: string }>;

export async function generateStaticParams() {
  const posts = await getPosts();
  return routing.locales.flatMap((locale) => posts.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props) {
  const { locale: raw, slug } = await params;
  const locale = initLocale(raw);
  const post = await getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: localeAlternates(locale, { pathname: '/blog/[slug]', params: { slug } }),
    openGraph: { type: 'article', images: [post.cover], publishedTime: post.date },
  };
}

export default async function PostPage({ params }: Props) {
  const { locale, slug } = await params;
  initLocale(locale);
  const site = await getSite();
  const post = await getPost(slug);
  if (!post) notFound();

  const [t, nav, common, format] = await Promise.all([
    getTranslations('BlogPage'),
    getTranslations('Nav'),
    getTranslations('Common'),
    getFormatter(),
  ]);
  const others = (await getPosts()).filter((p) => p.slug !== post.slug).slice(0, 2);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.cover,
    datePublished: post.date,
    inLanguage: 'en',
    publisher: { '@type': 'Organization', name: SITE.name },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="container-page pt-[78px] pb-14 md:pt-[104px]">
        <nav aria-label="Breadcrumb" className="text-[11px] font-bold tracking-[0.16em] uppercase">
          <ol className="flex flex-wrap items-center gap-2 text-ink/50">
            <li>
              <Link href="/" className="hover:text-brand">
                {nav('home')}
              </Link>
            </li>
            <li aria-hidden className="text-brand">/</li>
            <li>
              <Link href="/blog" className="hover:text-brand">
                {t('title')}
              </Link>
            </li>
          </ol>
        </nav>

        {/* title on the left, the cover photo beside it (no wide empty banner) */}
        <header className="mt-5 grid grid-cols-1 gap-6 border-b border-ink/10 pb-8 md:grid-cols-[minmax(0,1fr)_300px] md:items-center lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
          <div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold tracking-[0.16em] uppercase">
              <span className="rounded-full bg-brand px-2.5 py-1 text-white">{t(`topics.${post.topic}`)}</span>
              <span className="text-ink/60">{t('minRead', { n: post.minutes })}</span>
              <span aria-hidden className="text-ink/30">·</span>
              <span className="text-ink/60">{format.dateTime(new Date(post.date), { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </p>
            <h1 className="display mt-4 text-[clamp(30px,3.6vw,52px)] leading-[0.95] text-ink" lang="en">
              {post.title}
            </h1>
            <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-ink/85 md:text-base" lang="en">
              {post.excerpt}
            </p>
            {locale !== 'en' && <p className="mt-3 text-xs font-semibold text-ink/45">{t('englishOnly')}</p>}
          </div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] border-[1.5px] border-ink/15 bg-soft">
            <Image src={post.cover} alt="" fill priority sizes="(min-width: 1024px) 380px, (min-width: 768px) 300px, 92vw" className="photo-multiply object-contain p-5" />
          </div>
        </header>

        <div className="mt-9 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-14">
          {/* article body */}
          <div className="max-w-[700px] space-y-8" lang="en">
            {post.sections.map((s, i) => (
              <section key={i} id={s.heading ? `part-${i}` : undefined} className="scroll-mt-28">
                {s.heading && (
                  <h2 className="display flex items-center gap-3 text-[clamp(22px,2vw,30px)] leading-none text-ink">
                    <span aria-hidden className="h-[3px] w-6 flex-none rounded-full bg-brand" />
                    {s.heading}
                  </h2>
                )}
                {s.paragraphs.map((para) => (
                  <p key={para} className={`text-[15.5px] leading-[1.75] text-ink/85 ${s.heading ? 'mt-3' : ''} ${i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:font-[family-name:var(--font-display)] first-letter:text-5xl first-letter:leading-[0.8] first-letter:text-brand' : ''}`}>
                    {para}
                  </p>
                ))}
                {s.points && (
                  <ul className="mt-4 space-y-2 rounded-2xl border-l-[3px] border-brand bg-soft p-5">
                    {s.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-3 text-[14.5px] font-semibold text-ink">
                        <svg viewBox="0 0 16 16" aria-hidden className="mt-1 h-3.5 w-3.5 flex-none fill-none stroke-brand stroke-[2.4]">
                          <path d="m3 8.5 3 3 7-7" />
                        </svg>
                        {pt}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* side: contents of the article, then the next step */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {post.sections.some((s) => s.heading) && (
              <nav aria-label={t('contents')} className="hidden rounded-[20px] border-[1.5px] border-ink/15 p-5 lg:block">
                <p className="text-[11px] font-bold tracking-[0.2em] text-ink uppercase">{t('contents')}</p>
                <ol className="mt-3 space-y-1" lang="en">
                  {post.sections.map((s, i) =>
                    s.heading ? (
                      <li key={i}>
                        <a href={`#part-${i}`} className="group flex items-start gap-2 rounded-lg py-1.5 text-[13.5px] leading-snug font-semibold text-ink/85 hover:text-brand">
                          <span aria-hidden className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-ink/25 group-hover:bg-brand" />
                          {s.heading}
                        </a>
                      </li>
                    ) : null,
                  )}
                </ol>
              </nav>
            )}
            <div className="rounded-[20px] bg-ink p-6 text-white">
              <p className="text-[11px] font-bold tracking-[0.2em] text-brand uppercase">{t('ctaEyebrow')}</p>
              <p className="display mt-2 text-2xl leading-none">{t('ctaTitle')}</p>
              <p className="mt-3 text-sm leading-relaxed text-white/70">{t('ctaText')}</p>
              <Link href="/contact" className="btn mt-5 w-full">
                {common('requestSample')}
              </Link>
              <a href={whatsappLink(undefined, site.whatsapp)} target="_blank" rel="noopener noreferrer" className="mt-3 block text-center text-xs font-bold text-white/70 hover:text-white">
                {common('whatsapp')} →
              </a>
            </div>
          </aside>
        </div>
      </article>

      {/* more articles */}
      {others.length > 0 && (
        <section className="border-t border-ink/10 bg-soft py-12">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <h2 className="display text-2xl text-ink md:text-3xl">{t('related')}</h2>
              <Link href="/blog" className="text-xs font-bold tracking-[0.14em] text-brand uppercase hover:underline">
                {t('backToBlog')} →
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
              {others.map((p) => (
                <Link
                  key={p.slug}
                  href={{ pathname: '/blog/[slug]', params: { slug: p.slug } }}
                  className="group flex gap-4 rounded-[20px] border-[1.5px] border-ink bg-white p-3"
                >
                  <span className="relative aspect-square w-24 flex-none overflow-hidden rounded-2xl bg-soft">
                    <Image src={p.cover} alt="" fill sizes="96px" className="photo-multiply object-contain p-1" />
                  </span>
                  <span className="min-w-0 py-1 pr-2">
                    <span className="text-[10.5px] font-bold tracking-[0.16em] text-brand uppercase">{t(`topics.${p.topic}`)}</span>
                    <span className="display mt-1 block text-lg leading-tight text-ink group-hover:text-brand">{p.title}</span>
                    <span className="mt-1 block text-xs text-ink/50">{t('minRead', { n: p.minutes })}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
