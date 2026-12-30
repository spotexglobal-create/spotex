import { getTranslations } from 'next-intl/server';
import { ContactActions } from '@/components/ui/ContactActions';
import { PageIntro } from '@/components/ui/PageIntro';
import { initLocale, type LocaleParams } from '@/i18n/server';
import { localeAlternates } from '@/lib/seo';

type Item = { title: string; text: string };

export async function generateMetadata({ params }: LocaleParams) {
  const locale = initLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'PrivateLabel' });
  return { title: t('metaTitle'), description: t('metaDescription'), alternates: localeAlternates(locale, '/private-label') };
}

export default async function PrivateLabelPage({ params }: LocaleParams) {
  initLocale((await params).locale);
  const t = await getTranslations('PrivateLabel');
  const steps = t.raw('steps') as Item[];
  const options = t.raw('options') as Item[];

  return (
    <>
      <PageIntro compact eyebrow={t('eyebrow')} titleA={t('titleA')} titleB={t('titleB')} intro={t('intro')}>
        <ContactActions className="mt-6" />
      </PageIntro>

      <section className="container-page pb-12 md:pb-14">
        <h2 className="display text-[clamp(26px,3.2vw,42px)] text-ink">{t('stepsTitle')}</h2>
        {/* a real sequence, so the numbers carry meaning */}
        <ol className="m-steps mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-[16px] border-[1.5px] border-ink bg-white p-4">
              <span className="m-num display text-2xl text-brand">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-2 text-[13px] font-extrabold tracking-[0.08em] uppercase">{s.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-soft py-12 md:py-14">
        <div className="container-page">
          <h2 className="display text-[clamp(26px,3.2vw,42px)] text-ink">{t('optionsTitle')}</h2>
          <div className="m-list mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {options.map((o) => (
              <div key={o.title} className="rounded-[16px] border-[1.5px] border-ink bg-white p-5">
                <h3 className="display text-xl text-ink">{o.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed">{o.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-12 md:py-14">
        <ContactActions />
      </section>
    </>
  );
}
