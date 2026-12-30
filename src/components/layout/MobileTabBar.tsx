'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { whatsappLink } from '@/config/site';
import { Link, usePathname } from '@/i18n/navigation';

export const WHATSAPP_ICON =
  'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm4.6 12.6c-.2.6-1.1 1.1-1.6 1.2-.4 0-.9.1-2.9-.7-2.4-1-4-3.4-4.1-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.8.9c.3.1.4.2.5.3.1.2.1.6-.1 1.2Z';

const ITEM = 'flex h-full min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-bold';
const line = (d: string) => (
  <svg viewBox="0 0 24 24" aria-hidden className="h-[22px] w-[22px] fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/**
 * Phones and tablets: fixed bar at the bottom with the main destinations, the quote request in the middle.
 * Product pages show their own order bar in the same place (see the product page), so it steps aside there.
 */
export function MobileTabBar({ whatsapp }: { whatsapp: string }) {
  const t = useTranslations();
  const pathname = usePathname();
  // typed as the route pattern, but it can be the filled-in path too, so count the segments
  if (pathname.startsWith('/products/') && pathname.split('/').length > 3) return null;

  const tab = (href: '/' | '/products' | '/factory', label: string, icon: ReactNode) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return (
      <li className="min-w-0">
        <Link href={href} aria-current={active ? 'page' : undefined} className={`${ITEM} ${active ? 'text-brand' : 'text-ink/70'}`}>
          {icon}
          <span className="max-w-full truncate px-0.5">{label}</span>
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label={t('Nav.menu')} className="m-bar">
      <ul className="mx-auto grid h-full max-w-[520px] grid-cols-5">
        {tab('/', t('Nav.home'), line('M4 11 12 4l8 7v9h-5v-6H9v6H4z'))}
        {tab('/products', t('Nav.products'), line('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'))}
        <li className="min-w-0">
          <Link href="/contact" className={`${ITEM} text-ink`} aria-label={t('Common.requestQuote')} aria-current={pathname === '/contact' ? 'page' : undefined}>
            <span className="-mt-6 grid h-12 w-12 flex-none place-items-center rounded-full border-4 border-white bg-brand text-white shadow-[0_6px_16px_rgba(0,0,0,.2)]">
              {line('M6 3h9l4 4v14H6zM9 12h7M9 16h5')}
            </span>
            <span className="max-w-full truncate px-0.5">{t('Nav.quote')}</span>
          </Link>
        </li>
        {tab('/factory', t('Nav.factory'), line('M3 21V10l6 3.5V10l6 3.5V5h5v16zM8 17h1M13 17h1'))}
        <li className="min-w-0">
          <a href={whatsappLink(t('WhatsApp.prefill'), whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={t('WhatsApp.label')} className={`${ITEM} text-ink/70`}>
            <svg viewBox="0 0 24 24" aria-hidden className="h-[22px] w-[22px] fill-[#1fae54]">
              <path d={WHATSAPP_ICON} />
            </svg>
            <span className="max-w-full truncate px-0.5">WhatsApp</span>
          </a>
        </li>
      </ul>
    </nav>
  );
}
