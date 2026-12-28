'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export function HomeHeader({ locale = i18n.defaultLanguage }: { locale?: Locale }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const m = getMessages(locale);

  const navItems = [
    { label: m.navWorkflow, href: localePath(locale, '/#workflow') },
    { label: m.navThemes, href: localePath(locale, '/#themes') },
    { label: m.navOwnership, href: localePath(locale, '/#ownership') },
    { label: m.navDocs, href: localePath(locale, '/docs') },
    { label: m.navChangelog, href: localePath(locale, '/changelog') },
  ];

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    const nextDark = !root.classList.contains('dark');
    root.classList.toggle('dark', nextDark);
    try {
      localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
    setIsDark(nextDark);
  };

  return (
    <header className="sticky top-0 z-40 h-14 w-full border-b border-[rgba(23,28,29,0.1)] bg-[#f5f4ef]/88 backdrop-blur-md dark:border-[rgba(237,238,233,0.1)] dark:bg-[#0b1013]/88">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link
          href={localePath(locale, '/')}
          className="inline-flex items-center gap-2.5 text-[#171c1d] dark:text-[#edeee9]"
        >
          <span className="inline-flex size-6 items-center justify-center rounded-[2px] border border-[#b83326] bg-[#b83326]/10 font-ink text-xs font-semibold text-[#b83326] dark:border-[#e26354] dark:bg-[#e26354]/15 dark:text-[#e26354]">
            {m.sealMark}
          </span>
          <span className="font-ink text-[17px] font-semibold tracking-[0.14em]">{m.brandShort}</span>
        </Link>

        <nav aria-label={m.navAria} className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-ink text-[14px] tracking-[0.08em] text-[#586366] transition-colors hover:text-[#171c1d] dark:text-[#91a0a5] dark:hover:text-[#edeee9]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="https://github.com/coolerks/Fealdhord"
            target="_blank"
            rel="noreferrer"
            className="hidden text-xs tracking-wider text-[#586366] transition-colors hover:text-[#171c1d] lg:inline-flex dark:text-[#91a0a5] dark:hover:text-[#edeee9]"
          >
            GitHub
          </a>

          <LanguageSwitcher locale={locale} />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? m.navSwitchLight : m.navSwitchDark}
            title={isDark ? m.navSwitchLight : m.navSwitchDark}
            className="inline-flex size-8 items-center justify-center rounded-[2px] text-[#586366] transition-colors hover:text-[#171c1d] dark:text-[#91a0a5] dark:hover:text-[#edeee9]"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          <Link
            href={localePath(locale, '/download')}
            className="ink-btn-primary inline-flex h-8 items-center justify-center px-3.5 font-ink text-[13px] tracking-[0.08em]"
          >
            {m.navDownload}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={m.navOpenMenu}
            className="inline-flex size-8 items-center justify-center text-[#171c1d] md:hidden dark:text-[#edeee9]"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-[rgba(23,28,29,0.1)] bg-[#f5f4ef] px-5 py-3 md:hidden dark:border-white/10 dark:bg-[#0b1013]">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 font-ink text-sm tracking-[0.08em] text-[#171c1d] dark:text-[#edeee9]"
              >
                {item.label}
              </Link>
            ))}
            <a
              href="https://github.com/coolerks/Fealdhord"
              target="_blank"
              rel="noreferrer"
              className="py-2 text-sm text-[#586366] dark:text-[#91a0a5]"
            >
              {m.navGithubRepo}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
