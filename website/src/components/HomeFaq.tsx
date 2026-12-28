'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { InkVerticalScroll } from '@/components/InkWashArtwork';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export function HomeFaq({ locale = i18n.defaultLanguage }: { locale?: Locale }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const m = getMessages(locale);

  const items = [
    { q: m.faq1Q, a: m.faq1A },
    { q: m.faq2Q, a: m.faq2A },
    { q: m.faq3Q, a: m.faq3A },
    { q: m.faq4Q, a: m.faq4A },
    { q: m.faq5Q, a: m.faq5A },
    { q: m.faq6Q, a: m.faq6A },
  ];

  return (
    <section className="mx-auto w-full max-w-[1200px] px-5 py-24 sm:px-8 sm:py-32">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-2.5 text-xs tracking-[0.16em] text-[var(--ink-faint)]">
            <span className="ink-seal size-5 font-ink text-[11px] font-semibold">{m.faqSeal}</span>
            <span className="font-ink">{m.faqEyebrow}</span>
          </div>
          <h2 className="font-ink mt-3 text-3xl font-semibold tracking-[0.04em] text-[var(--ink-charcoal)] sm:text-4xl">
            {m.faqHeading}
          </h2>
          <p className="mt-3 text-sm leading-[1.85] text-[var(--ink-muted)]">
            {m.faqDesc}
          </p>
          <div className="mt-5">
            <Link
              href={localePath(locale, '/docs')}
              className="inline-flex items-center gap-1.5 border-b border-[var(--ink-indigo)] pb-0.5 font-ink text-sm tracking-wider text-[var(--ink-indigo)] transition-opacity hover:opacity-75"
            >
              <span>{m.faqDocsLink}</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-10 hidden lg:block">
            <InkVerticalScroll className="h-[252px] w-[212px]" />
          </div>
        </div>

        <div className="divide-y divide-[var(--ink-line)] border-y border-[var(--ink-line-strong)] lg:col-span-8">
          {items.map((item, idx) => {
            const open = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open ? null : idx)}
                  className="flex w-full items-baseline justify-between gap-6 py-5 text-left transition-colors hover:text-[var(--ink-indigo)]"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-ink text-xs font-semibold text-[var(--ink-seal)]">
                      {m.faqQ}
                    </span>
                    <span className="font-ink text-[16px] font-medium tracking-wide text-[var(--ink-charcoal)]">
                      {item.q}
                    </span>
                  </span>
                  <span className="shrink-0 font-ink text-xs tracking-widest text-[var(--ink-faint)]">
                    {open ? m.faqCollapse : m.faqExpand}
                  </span>
                </button>
                {open && (
                  <div className="flex items-baseline gap-3 pb-6 pr-8">
                    <span className="font-ink text-xs font-semibold text-[var(--ink-indigo)]">
                      {m.faqA}
                    </span>
                    <p className="text-sm leading-[1.9] text-[var(--ink-muted)]">
                      {item.a}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
