'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { FaqReadingCorner } from '@/components/EditorialIllustrations';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export function HomeFaq({ locale = i18n.defaultLanguage }: { locale?: Locale }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const m = getMessages(locale);

  const items = [
    { q: m.faq1Q, a: m.faq1A },
    { q: m.faq2Q, a: m.faq2A },
    { q: m.faq3Q, a: m.faq3A },
    { q: m.faq7Q, a: m.faq7A },
    { q: m.faq4Q, a: m.faq4A },
    { q: m.faq5Q, a: m.faq5A },
    { q: m.faq6Q, a: m.faq6A },
  ];

  return (
    <section className="mx-auto w-full max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4">
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[var(--fh-accent)]">
            {m.faqEyebrow}
          </p>
          <h2 className="font-editorial mt-2.5 text-3xl font-semibold tracking-[-0.02em] text-[var(--fh-ink)] sm:text-4xl">
            {m.faqHeading}
          </h2>
          <p className="mt-3 text-sm leading-[1.75] text-[var(--fh-muted)]">
            {m.faqDesc}
          </p>
          <div className="mt-5">
            <Link
              href={localePath(locale, '/docs')}
              className="inline-flex items-center gap-1 text-sm font-medium text-[var(--fh-accent)] transition-opacity hover:opacity-80"
            >
              <span>{m.faqDocsLink}</span>
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-10 hidden lg:block">
            <FaqReadingCorner className="h-[196px] w-[224px]" />
          </div>
        </div>

        <div className="divide-y divide-[var(--fh-border)] border-y border-[var(--fh-border)] lg:col-span-8">
          {items.map((item, idx) => {
            const open = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left transition-colors hover:text-[var(--fh-accent)]"
                >
                  <span className="text-[15.5px] font-medium text-[var(--fh-ink)]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-[var(--fh-faint)] transition-transform duration-200 ${
                      open ? 'rotate-180 text-[var(--fh-ink)]' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="pb-5 pr-8 text-sm leading-[1.8] text-[var(--fh-muted)]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
