'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { whatsappLink } from '@/config/site';

const SEEN = 'spx-wa-note';

/**
 * Floating WhatsApp helper in the bottom-right corner: a cartoon WhatsApp bubble that waves its hand.
 * A short label sits next to it ("Need help? Chat with us"); closing it keeps it closed for the rest
 * of the visit. Wide screens only: phones have WhatsApp in the bottom bar (MobileTabBar).
 */
export function WhatsAppHelper({ number }: { number: string }) {
  const t = useTranslations('WhatsApp');
  // the label shows from the start; once closed it stays closed for the rest of the visit
  const [note, setNote] = useState(true);
  useEffect(() => {
    if (sessionStorage.getItem(SEEN)) setNote(false);
  }, []);

  const close = () => {
    setNote(false);
    sessionStorage.setItem(SEEN, '1');
  };

  const href = whatsappLink(t('prefill'), number);

  return (
    <div className="wa-helper max-lg:hidden fixed right-4 bottom-4 z-[60] flex items-end gap-2 sm:right-6 sm:bottom-6">
      {note && (
        <div className="wa-note relative mb-3 w-[200px] rounded-2xl sm:w-[220px] border-[1.5px] border-ink bg-white p-3.5 pr-8 shadow-[0_14px_34px_rgba(0,0,0,.16)]">
          <button
            type="button"
            onClick={close}
            aria-label={t('close')}
            className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full text-ink/60 transition-colors hover:bg-soft hover:text-ink"
          >
            <svg viewBox="0 0 24 24" aria-hidden className="h-3.5 w-3.5 fill-none stroke-current stroke-[2.5]">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
          <a href={href} target="_blank" rel="noopener noreferrer" onClick={close} className="block">
            <span className="block text-[13px] font-extrabold text-ink">{t('greeting')}</span>
            <span className="mt-1 block text-[12px] leading-snug text-ink/80">{t('text')}</span>
            <span className="mt-2 inline-block text-[11px] font-bold tracking-[0.12em] text-brand uppercase">{t('cta')} →</span>
          </a>
        </div>
      )}

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={close}
        aria-label={t('label')}
        title={t('label')}
        className="wa-bot block h-[76px] w-[76px] flex-none transition-transform duration-200 hover:scale-110 sm:h-[88px] sm:w-[88px]"
      >
        <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(0,0,0,.22)]" aria-hidden>
          {/* waving arm (behind the body), turns at the shoulder */}
          <g className="wa-arm">
            <path d="M90 66 Q100 54 104 40" fill="none" stroke="#1da851" strokeWidth="9" strokeLinecap="round" />
            <circle cx="105" cy="34" r="8.5" fill="#fff" stroke="#0b0b0b" strokeWidth="2.5" />
            <path d="M101 30v-5M105 28.5v-6M109 30v-5" stroke="#0b0b0b" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <g className="wa-body">
            {/* the WhatsApp bubble: round body with the tail at the bottom left */}
            <path d="M33 86 L21 108 L46 99 Z" fill="#25D366" stroke="#0b0b0b" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="58" cy="62" r="40" fill="#25D366" stroke="#0b0b0b" strokeWidth="3" />
            <path d="M31 92 L25 103 L41 97" fill="#25D366" />
            <circle cx="58" cy="62" r="30" fill="none" stroke="#fff" strokeWidth="4.5" />
            {/* face */}
            <g className="wa-eyes">
              <ellipse cx="48" cy="55" rx="5.5" ry="7" fill="#fff" />
              <ellipse cx="68" cy="55" rx="5.5" ry="7" fill="#fff" />
              <circle cx="49.5" cy="56.5" r="3" fill="#0b0b0b" />
              <circle cx="69.5" cy="56.5" r="3" fill="#0b0b0b" />
            </g>
            <circle cx="40" cy="68" r="4" fill="#ff8fa3" opacity=".75" />
            <circle cx="76" cy="68" r="4" fill="#ff8fa3" opacity=".75" />
            <path d="M47 69 Q58 81 69 69" fill="#fff" stroke="#0b0b0b" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        </svg>
      </a>
    </div>
  );
}
