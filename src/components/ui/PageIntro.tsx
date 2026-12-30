import type { ReactNode } from 'react';

/** Standard top block for inner pages: eyebrow, two-tone heading, intro text. */
export function PageIntro({
  eyebrow,
  titleA,
  titleB,
  intro,
  children,
  compact,
}: {
  eyebrow: string;
  titleA: string;
  titleB?: string;
  intro?: string;
  children?: ReactNode;
  /** Smaller heading and spacing, for pages with a lot of content below. */
  compact?: boolean;
}) {
  return (
    <section className={`container-page ${compact ? 'pt-[78px] pb-6 md:pt-[104px] md:pb-8' : 'pt-28 pb-8 md:pt-32 md:pb-10'}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className={`display text-ink text-balance ${compact ? 'mt-3 text-[clamp(34px,4.6vw,64px)] leading-[0.95]' : 'mt-4 text-[clamp(48px,8vw,120px)]'}`}>
        {titleA}
        {titleB && (
          <>
            {' '}
            <span className="text-brand">{titleB}</span>
          </>
        )}
      </h1>
      {intro && <p className={`max-w-2xl leading-relaxed ${compact ? 'mt-4 text-[15px] md:text-base' : 'mt-6 text-base md:text-lg'}`}>{intro}</p>}
      {children}
    </section>
  );
}
