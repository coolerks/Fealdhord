'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';

const NAV_ITEMS = [
  { label: '工作流', href: '/#workflow' },
  { label: '主题', href: '/#themes' },
  { label: '文档', href: '/docs' },
  { label: '更新日志', href: '/changelog' },
];

export function HomeHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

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
    <header className="sticky top-0 z-40 h-15 w-full border-b border-[rgba(19,23,34,0.1)] bg-[#fdfdfc]/88 backdrop-blur-xl dark:border-[rgba(237,241,247,0.1)] dark:bg-[#0d111a]/88">
      <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 text-[#131722] dark:text-[#edf1f7]"
        >
          <img
            src="/appicon.png"
            alt="折栈 Fealdhord"
            className="size-6.5 rounded-[7px] ring-1 ring-black/15 transition group-hover:-rotate-3 dark:ring-white/20"
          />
          <span className="text-[15px] font-bold tracking-tight">折栈</span>
          <span className="hidden rounded border border-[rgba(19,23,34,0.15)] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] text-[#525969] uppercase sm:inline dark:border-white/15 dark:text-[#9aa4b8]">
            Fealdhord
          </span>
        </Link>

        <nav aria-label="主导航" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium text-[#525969] transition hover:text-[#131722] dark:text-[#9aa4b8] dark:hover:text-[#edf1f7]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="https://github.com/coolerks/Fealdhord"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium text-[#525969] transition hover:bg-black/[0.04] hover:text-[#131722] sm:inline-flex dark:text-[#9aa4b8] dark:hover:bg-white/[0.06] dark:hover:text-[#edf1f7]"
          >
            GitHub
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
            title={isDark ? '切换到浅色模式' : '切换到深色模式'}
            className="inline-flex size-8.5 items-center justify-center rounded-lg border border-transparent text-[#525969] transition hover:border-[rgba(19,23,34,0.15)] hover:text-[#131722] dark:text-[#9aa4b8] dark:hover:border-white/15 dark:hover:text-[#edf1f7]"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          <Link
            href="/download"
            className="inline-flex h-8.5 items-center justify-center rounded-lg border-[1.5px] border-[#131722] bg-[#131722] px-3.5 text-[13px] font-semibold text-white shadow-[2px_2px_0_0_#2554d7] transition hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_0_#2554d7] dark:border-[#edf1f7] dark:bg-[#edf1f7] dark:text-[#0d111a] dark:shadow-[2px_2px_0_0_#608eff]"
          >
            下载
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="打开菜单"
            className="inline-flex size-8.5 items-center justify-center rounded-lg text-[#131722] hover:bg-black/[0.05] md:hidden dark:text-[#edf1f7] dark:hover:bg-white/[0.08]"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-[rgba(19,23,34,0.1)] bg-[#fdfdfc]/96 px-5 py-3 backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0d111a]/96">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2.5 py-2 text-sm font-medium text-[#131722] hover:bg-black/[0.04] dark:text-[#edf1f7] dark:hover:bg-white/[0.06]"
              >
                {item.label}
              </Link>
            ))}
            <a
              href="https://github.com/coolerks/Fealdhord"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-2.5 py-2 text-sm font-medium text-[#525969] hover:bg-black/[0.04] dark:text-[#9aa4b8] dark:hover:bg-white/[0.06]"
            >
              GitHub 仓库
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
