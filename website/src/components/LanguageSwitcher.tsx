'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Check, ChevronDown, Globe } from 'lucide-react';
import {
  LOCALE_ITEMS,
  localePath,
  stripLocaleFromPath,
  type Locale,
} from '@/lib/i18n';
import { getMessages } from '@/i18n';

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const m = getMessages(locale);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentItem =
    LOCALE_ITEMS.find((item) => item.locale === locale) ?? LOCALE_ITEMS[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LOCALE_ITEMS;
    return LOCALE_ITEMS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(q)),
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());

    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleSelect = (nextLocale: Locale) => {
    setOpen(false);
    if (nextLocale === locale) return;
    const basePath = stripLocaleFromPath(pathname);
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.push(`${localePath(nextLocale, basePath)}${search}${hash}`);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={m.langLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#6b7280] transition-colors hover:bg-black/[0.04] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-white/[0.06] dark:hover:text-[#f3f4f6]"
      >
        <Globe className="size-3.5" />
        <span className="hidden sm:inline">{currentItem.name}</span>
        <ChevronDown
          className={`size-3 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1.5 w-48 rounded-xl border border-black/[0.09] bg-white p-1.5 text-[#111827] shadow-lg shadow-black/[0.08] dark:border-white/[0.12] dark:bg-[#14171d] dark:text-[#f3f4f6] dark:shadow-black/40">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={m.langSearchPlaceholder}
            aria-label={m.langSearchPlaceholder}
            className="mb-1.5 w-full rounded-lg border border-black/[0.08] bg-[#f4f5f7]/70 px-2.5 py-1.5 text-xs outline-none transition-colors focus:border-[#2563eb] focus:bg-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:focus:border-[#60a5fa] dark:focus:bg-[#181c23]"
          />
          <ul role="listbox" aria-label={m.langLabel} className="max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="px-2 py-2 text-center text-xs text-[#6b7280] dark:text-[#9ca3af]">
                {m.langNoMatch}
              </li>
            ) : (
              filtered.map((item) => {
                const active = item.locale === locale;
                return (
                  <li key={item.locale} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.locale)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'bg-[#2563eb]/10 font-medium text-[#1d4ed8] dark:bg-[#60a5fa]/15 dark:text-[#93c5fd]'
                          : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span>{item.name}</span>
                      {active && <Check className="size-3.5 text-[#2563eb] dark:text-[#60a5fa]" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
