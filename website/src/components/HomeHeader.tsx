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
    <header className="sticky top-0 z-40 h-14 w-full border-b border-black/[0.06] bg-[#fcfcfd]/82 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0b0d10]/82">
      <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between px-5 sm:px-8">
        <Link
          href={localePath(locale, '/')}
          className="inline-flex items-center gap-2.5 text-[#111827] transition-opacity hover:opacity-85 dark:text-[#f3f4f6]"
        >
          <img
            src="/appicon.png"
            alt=""
            width={26}
            height={26}
            className="size-[26px] rounded-[7px] shadow-xs ring-1 ring-black/[0.07] dark:ring-white/[0.12]"
          />
          <span className="text-[15px] font-semibold tracking-[-0.01em]">{m.brandShort}</span>
        </Link>

        <nav aria-label={m.navAria} className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium text-[#6b7280] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <a
            href="https://github.com/coolerks/Fealdhord"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-lg px-2 py-1.5 text-[13px] font-medium text-[#6b7280] transition-colors hover:bg-black/[0.04] hover:text-[#111827] lg:inline-flex dark:text-[#9ca3af] dark:hover:bg-white/[0.06] dark:hover:text-[#f3f4f6]"
          >
            GitHub
          </a>

          <LanguageSwitcher locale={locale} />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? m.navSwitchLight : m.navSwitchDark}
            title={isDark ? m.navSwitchLight : m.navSwitchDark}
            className="inline-flex size-8 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-black/[0.04] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-white/[0.06] dark:hover:text-[#f3f4f6]"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          <Link
            href={localePath(locale, '/download')}
            className="fh-btn-primary ml-1 inline-flex h-8 items-center justify-center rounded-lg px-3.5 text-[13px] font-medium"
          >
            {m.navDownload}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={m.navOpenMenu}
            className="inline-flex size-8 items-center justify-center rounded-lg text-[#111827] hover:bg-black/[0.04] md:hidden dark:text-[#f3f4f6] dark:hover:bg-white/[0.06]"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-black/[0.06] bg-[#fcfcfd] px-5 py-3 md:hidden dark:border-white/[0.08] dark:bg-[#0b0d10]">
          <nav className="flex flex-col gap-0.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-medium text-[#111827] hover:bg-black/[0.04] dark:text-[#f3f4f6] dark:hover:bg-white/[0.06]"
              >
                {item.label}
              </Link>
            ))}
            <a
              href="https://github.com/coolerks/Fealdhord"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-2 py-2 text-sm text-[#6b7280] hover:bg-black/[0.04] dark:text-[#9ca3af] dark:hover:bg-white/[0.06]"
            >
              {m.navGithubRepo}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
