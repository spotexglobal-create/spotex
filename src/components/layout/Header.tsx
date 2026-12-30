'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useLenis } from '@/components/motion/SmoothScroll';
import { SITE } from '@/config/site';
import { Link, usePathname } from '@/i18n/navigation';
import { FactoryMenu } from './FactoryMenu';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ProductsMenu, type MenuCategory } from './ProductsMenu';
import { NAV_ITEMS } from './nav-items';

export function Header({ categories }: { categories: MenuCategory[] }) {
  const t = useTranslations();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // close the mobile menu after navigating
  useEffect(() => setMenuOpen(false), [pathname]);
  // the pathname is the route pattern, so it stays the same between two categories: any link closes the menu too
  // (also the ones in the bottom bar)
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => (e.target as Element).closest('a') && setMenuOpen(false);
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [menuOpen]);

  // while the mobile menu is open the page behind it stays still; only the menu scrolls
  const lenis = useLenis();
  useEffect(() => {
    if (!menuOpen) return;
    lenis?.stop();
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = '';
      lenis?.start();
    };
  }, [menuOpen, lenis]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
        menuOpen ? 'bg-white' : scrolled && pathname !== '/' ? 'bg-white/95 shadow-[0_1px_0_var(--color-line)] backdrop-blur' : scrolled ? 'max-lg:bg-white max-lg:shadow-[0_1px_0_var(--color-line)]' : ''
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        {t('Nav.skip')}
      </a>
      <div className="container-page flex h-[60px] items-center lg:h-[72px] justify-between gap-4">
        <Link href="/" className="site-logo relative inline-flex shrink-0" aria-label={SITE.name}>
          <Image src={SITE.logo} alt={SITE.name} width={180} height={50} unoptimized className="h-[36px] w-auto lg:h-[50px]" priority />
          {/* white lettering, shown while a dark home scene is behind the header (globals.css); phones have a white header */}
          <Image src={SITE.logoLight} alt="" aria-hidden width={180} height={50} unoptimized className="absolute inset-0 hidden h-full w-full lg:block" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-6 rounded-full border-[1.5px] border-ink/20 bg-white/95 px-6 py-3 text-xs font-bold tracking-[0.12em] uppercase">
            {NAV_ITEMS.map((item) =>
              item.href === '/products' ? (
                <ProductsMenu key={item.href} label={t(`Nav.${item.label}`)} active={isActive(item.href)} categories={categories} />
              ) : item.href === '/factory' ? (
                <FactoryMenu key={item.href} label={t(`Nav.${item.label}`)} active={isActive(item.href)} />
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`transition-colors hover:text-brand ${isActive(item.href) ? 'text-brand' : 'text-ink/80'}`}
                  >
                    {t(`Nav.${item.label}`)}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href="/contact" className="btn hidden lg:inline-flex">
            {t('Common.requestQuote')}
          </Link>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-white lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? t('Nav.close') : t('Nav.menu')}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          // its own scroll area (data-lenis-prevent: the smooth scroller leaves it alone)
          data-lenis-prevent
          className="container-page h-[calc(100dvh-124px)] overflow-y-auto overscroll-contain border-t border-line bg-white pb-8 lg:hidden"
        >
          {/* categories as photo tiles, the last tile opens the whole catalogue */}
          <ul className="grid grid-cols-3 gap-2.5 pt-4 sm:grid-cols-6">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={{ pathname: '/products/[category]', params: { category: c.slug } }} className="block h-full overflow-hidden rounded-2xl border-[1.5px] border-ink/20 active:border-brand">
                  <span className="relative block h-[84px] bg-soft">
                    {c.cover && <Image src={c.cover} alt="" fill sizes="120px" className="photo-multiply object-contain p-1.5" />}
                  </span>
                  <span className="block px-1 py-2 text-center text-[11px] leading-tight font-bold break-words hyphens-auto text-ink">{c.name}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/products" className="flex h-full min-h-[84px] flex-col items-center justify-center gap-1 rounded-2xl bg-brand p-2 text-center text-[11.5px] leading-tight font-bold text-white">
                <span aria-hidden className="text-xl leading-none">→</span>
                {t('Nav.allProducts')}
              </Link>
            </li>
          </ul>
          <ul className="mt-4 border-t border-line">
            {NAV_ITEMS.filter((item) => item.href !== '/' && item.href !== '/products').map((item) => (
              <li key={item.href} className="border-b border-line">
                <Link href={item.href} className={`display flex items-center justify-between py-3.5 text-[26px] leading-none ${isActive(item.href) ? 'text-brand' : 'text-ink'}`}>
                  {t(`Nav.${item.label}`)}
                  <span aria-hidden className="font-sans text-base text-brand">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/contact" className="btn mt-5 w-full">
            {t('Common.requestQuote')}
          </Link>
        </nav>
      )}
    </header>
  );
}
