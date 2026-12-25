'use client';

import {
  AI_BRANDS,
  ROW_1_TESTIMONIALS,
  ROW_2_TESTIMONIALS,
  ROW_3_TESTIMONIALS,
  type AIBrandId,
  type AITestimonial,
} from '@/data/ai-testimonials';
import { RisoVoicesArt } from '@/components/RisoIllustrations';

function AIBrandAvatar({ brand }: { brand: AIBrandId }) {
  const meta = AI_BRANDS[brand];

  return (
    <span
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full ring-1 ring-black/15 dark:ring-white/20"
      style={{ backgroundColor: meta.bg, color: meta.fg }}
      aria-hidden="true"
    >
      {brand === 'openai' ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v5M12 16v5M4.2 7.5l4.3 2.5M15.5 14l4.3 2.5M19.8 7.5l-4.3 2.5M8.5 14l-4.3 2.5" strokeLinecap="round" />
        </svg>
      ) : brand === 'claude' ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" />
        </svg>
      ) : brand === 'gemini' ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
          <path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z" />
        </svg>
      ) : brand === 'deepseek' ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15c2-5 6-8 11-7 2 .4 3.8 1.8 5 4-2.2 3.5-5.6 5.5-10 5.5-2.6 0-4.6-.9-6-2.5Z" />
          <circle cx="14.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      ) : brand === 'cursor' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor">
          <path d="M5 3.5 19.5 11l-6.4 1.9L11.2 19.5 5 3.5Z" />
        </svg>
      ) : brand === 'perplexity' ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v18M5 8l7 4 7-4M5 16l7-4 7 4" />
        </svg>
      ) : brand === 'grok' ? (
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M18 6 6 18M7 7l10 10" />
        </svg>
      ) : brand === 'ollama' ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="13" r="6" />
          <path d="M9 8V4.5M15 8V4.5" />
          <circle cx="10" cy="12.5" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="14" cy="12.5" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        <span className="text-[11px] font-bold tracking-tight">{meta.mark}</span>
      )}
    </span>
  );
}

function TestimonialCard({ item }: { item: AITestimonial }) {
  return (
    <figure className="riso-card flex w-[332px] shrink-0 flex-col justify-between rounded-2xl p-5 transition hover:border-[var(--riso-ink)]/45">
      <blockquote className="text-[13px] leading-[1.65] text-[var(--riso-ink,inherit)]/90">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-2.5 border-t border-[var(--riso-line,rgba(19,23,34,0.1))] pt-3.5">
        <AIBrandAvatar brand={item.brand} />
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[var(--riso-ink,inherit)]">
            {item.name}
          </div>
          <div className="truncate text-[11px] text-[var(--riso-faint,inherit)]">
            {item.role}
          </div>
        </div>
      </figcaption>
    </figure>
  );
}

function MarqueeRow({
  items,
  direction,
  durationSec,
}: {
  items: AITestimonial[];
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
            <TestimonialCard key={`a-${item.brand}-${idx}`} item={item} />
          ))}
        </div>
        <div className="flex shrink-0 gap-3.5" aria-hidden="true">
          {items.map((item, idx) => (
            <TestimonialCard key={`b-${item.brand}-${idx}`} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AITestimonialMarquee() {
  return (
    <section className="border-t border-[var(--riso-line)] py-24 sm:py-28">
      <div className="mx-auto mb-10 grid max-w-[1240px] gap-4 px-5 sm:px-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--riso-blue)] uppercase">
            <span className="size-2 rounded-full bg-[var(--riso-yellow)] ring-1 ring-[var(--riso-ink)]" />
            <span>04 · AI VOICES</span>
          </div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.035em] text-[var(--riso-ink)] sm:text-5xl sm:leading-[1.12]">
            听听各家 AI 怎么夸折栈。
          </h2>
        </div>
        <div className="flex flex-col items-start gap-2 lg:col-span-5 lg:items-end lg:text-right">
          <RisoVoicesArt className="hidden h-[76px] w-[140px] lg:block" />
          <p className="text-sm leading-relaxed text-[var(--riso-muted)]">
            20 位 AI 助手的“使用体验”——角色是玩梗，夸的每一项功能都是真本事。悬停任意卡片可暂停细看。
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <MarqueeRow items={ROW_1_TESTIMONIALS} direction="right" durationSec={95} />
        <MarqueeRow items={ROW_2_TESTIMONIALS} direction="left" durationSec={105} />
        <MarqueeRow items={ROW_3_TESTIMONIALS} direction="right" durationSec={100} />
      </div>
    </section>
  );
}
