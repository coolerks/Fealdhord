'use client';

import {
  AI_BRANDS,
  type AIBrandId,
  type AITestimonial,
} from '@/data/ai-testimonials';
import { formatQuote, getTestimonialRows } from '@/data/ai-testimonials-i18n';
import { i18n, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

function AIBrandAvatar({ brand }: { brand: AIBrandId }) {
  const meta = AI_BRANDS[brand];

  return (
    <span
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-[2px] ring-1 ring-black/10 dark:ring-white/15"
      style={{ backgroundColor: meta.bg, color: meta.fg }}
      aria-hidden="true"
    >
      {brand === 'openai' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v5M12 16v5M4.2 7.5l4.3 2.5M15.5 14l4.3 2.5M19.8 7.5l-4.3 2.5M8.5 14l-4.3 2.5" strokeLinecap="round" />
        </svg>
      ) : brand === 'claude' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" />
        </svg>
      ) : brand === 'gemini' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor">
          <path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z" />
        </svg>
      ) : brand === 'deepseek' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15c2-5 6-8 11-7 2 .4 3.8 1.8 5 4-2.2 3.5-5.6 5.5-10 5.5-2.6 0-4.6-.9-6-2.5Z" />
          <circle cx="14.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      ) : brand === 'cursor' ? (
        <svg viewBox="0 0 24 24" className="size-3" fill="currentColor">
          <path d="M5 3.5 19.5 11l-6.4 1.9L11.2 19.5 5 3.5Z" />
        </svg>
      ) : brand === 'perplexity' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v18M5 8l7 4 7-4M5 16l7-4 7 4" />
        </svg>
      ) : brand === 'grok' ? (
        <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M18 6 6 18M7 7l10 10" />
        </svg>
      ) : brand === 'ollama' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="13" r="6" />
          <path d="M9 8V4.5M15 8V4.5" />
          <circle cx="10" cy="12.5" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="14" cy="12.5" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        <span className="text-[10px] font-bold tracking-tight">{meta.mark}</span>
      )}
    </span>
  );
}

function TestimonialCard({ item, locale }: { item: AITestimonial; locale: Locale }) {
  return (
    <figure className="flex w-[328px] shrink-0 flex-col justify-between border border-[var(--ink-line,rgba(23,28,29,0.13))] bg-[var(--ink-surface,#fbfbf8)] p-5 transition-colors hover:border-[var(--ink-line-strong,rgba(23,28,29,0.28))]">
      <blockquote className="text-[13px] leading-[1.78] text-[var(--ink-heavy,inherit)]">
        {formatQuote(item.quote, locale)}
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-2.5 border-t border-[var(--ink-line,rgba(23,28,29,0.1))] pt-3">
        <AIBrandAvatar brand={item.brand} />
        <div className="min-w-0">
          <div className="truncate font-ink text-xs font-semibold tracking-wider text-[var(--ink-charcoal,inherit)]">
            {item.name}
          </div>
          <div className="truncate text-[11px] text-[var(--ink-faint,inherit)]">
            {item.role}
          </div>
        </div>
      </figcaption>
    </figure>
  );
}

function MarqueeRow({
  items,
  locale,
  direction,
  durationSec,
}: {
  items: AITestimonial[];
  locale: Locale;
  direction: 'left' | 'right';
  durationSec: number;
}) {
  return (
    <div className="fealdhord-marquee-row fealdhord-marquee-mask overflow-hidden py-1.5">
      <div
        className="fealdhord-marquee-track gap-3.5"
        data-direction={direction}
        style={{ '--marquee-duration': `${durationSec}s` } as React.CSSProperties}
      >
        <div className="flex shrink-0 gap-3.5">
          {items.map((item, idx) => (
            <TestimonialCard key={`a-${item.brand}-${idx}`} item={item} locale={locale} />
          ))}
        </div>
        <div className="flex shrink-0 gap-3.5" aria-hidden="true">
          {items.map((item, idx) => (
            <TestimonialCard key={`b-${item.brand}-${idx}`} item={item} locale={locale} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AITestimonialMarquee({
  locale = i18n.defaultLanguage,
}: {
  locale?: Locale;
}) {
  const m = getMessages(locale);
  const [row1, row2, row3] = getTestimonialRows(locale);

  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto mb-12 flex max-w-[1200px] flex-col gap-4 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-xs tracking-[0.16em] text-[var(--ink-faint)]">
            <span className="ink-seal size-5 font-ink text-[11px] font-semibold">
              {m.marqueeSeal}
            </span>
            <span className="font-ink">{m.marqueeEyebrow}</span>
          </div>
          <h2 className="font-ink mt-3 text-3xl font-semibold tracking-[0.04em] text-[var(--ink-charcoal)] sm:text-4xl">
            {m.marqueeHeading}
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[var(--ink-muted)] lg:text-right">
          {m.marqueeSubtitle}
        </p>
      </div>

      <div className="space-y-3">
        <MarqueeRow items={row1} locale={locale} direction="right" durationSec={95} />
        <MarqueeRow items={row2} locale={locale} direction="left" durationSec={105} />
        <MarqueeRow items={row3} locale={locale} direction="right" durationSec={100} />
      </div>
    </section>
  );
}
