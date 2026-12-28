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
        className="inline-flex h-8 items-center gap-1.5 rounded-[2px] px-2 text-xs text-[#586366] transition-colors hover:text-[#171c1d] dark:text-[#91a0a5] dark:hover:text-[#edeee9]"
      >
        <Globe className="size-3.5" />
        <span className="hidden sm:inline">{currentItem.name}</span>
        <ChevronDown
          className={`size-3 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1.5 w-48 rounded-lg border border-[rgba(23,28,29,0.14)] bg-[#f9f8f4] p-1.5 text-[#171c1d] shadow-lg dark:border-white/15 dark:bg-[#11171b] dark:text-[#edeee9]">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={m.langSearchPlaceholder}
            aria-label={m.langSearchPlaceholder}
            className="mb-1.5 w-full rounded border border-[rgba(23,28,29,0.12)] bg-transparent px-2 py-1 text-xs outline-none focus:border-[#b83326] dark:border-white/15 dark:focus:border-[#e26354]"
          />
          <ul role="listbox" aria-label={m.langLabel} className="max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="px-2 py-2 text-center text-xs text-[#586366] dark:text-[#91a0a5]">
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
                      className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'bg-[rgba(23,28,29,0.08)] font-medium dark:bg-white/10'
                          : 'hover:bg-[rgba(23,28,29,0.05)] dark:hover:bg-white/5'
                      }`}
                    >
                      <span>{item.name}</span>
                      {active && <Check className="size-3.5 text-[#b83326] dark:text-[#e26354]" />}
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
