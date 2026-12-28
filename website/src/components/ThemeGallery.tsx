'use client';

import { useState } from 'react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import themesData from '@/data/builtin-themes.json';
import { localizeTheme } from '@/data/themes-i18n';
import { i18n, type Locale } from '@/lib/i18n';
import { formatMessage, getMessages } from '@/i18n';

interface ThemePreviewSpec {
  background: string;
  sidebar: string;
  foreground: string;
  primary: string;
  card: string;
  border: string;
}

interface ThemeMeta {
  id: string;
  name: string;
  description: string;
  preview: {
    light: ThemePreviewSpec;
    dark: ThemePreviewSpec;
  };
}

const THEMES = themesData as ThemeMeta[];

const FEATURED_IDS = [
  'builtin:sujian',
  'builtin:porcelain',
  'builtin:paper-craft',
  'builtin:fresh-breeze',
  'builtin:eink',
  'builtin:editorial',
  'builtin:swiss',
  'builtin:terminal',
  'builtin:sketch',
];

export function ThemeGallery({ locale = i18n.defaultLanguage }: { locale?: Locale }) {
  const [themeId, setThemeId] = useState<string>('builtin:sujian');
  const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light');
  const [expanded, setExpanded] = useState<boolean>(false);
  const m = getMessages(locale);

  const localizedThemes = THEMES.map((t) => localizeTheme(t, locale));
  const visibleThemes = expanded
    ? localizedThemes
    : localizedThemes.filter((t) => FEATURED_IDS.includes(t.id));

  const current = localizedThemes.find((t) => t.id === themeId) ?? localizedThemes[0];

  return (
    <section
      id="themes"
      className="mx-auto w-full max-w-[1200px] px-5 py-24 sm:px-8 sm:py-32"
    >
      <div className="flex flex-col gap-6 border-b border-[var(--ink-line)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-xs tracking-[0.16em] text-[var(--ink-faint)]">
            <span className="ink-seal size-5 font-ink text-[11px] font-semibold">
              {m.themesSeal}
            </span>
            <span className="font-ink">{m.themesEyebrow}</span>
          </div>
          <h2 className="font-ink mt-3 text-3xl font-semibold tracking-[0.04em] text-[var(--ink-charcoal)] sm:text-4xl">
            {m.themesHeading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-6 font-ink text-xs tracking-[0.12em]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPreviewMode('light')}
              className={`pb-1 transition-colors ${
                previewMode === 'light'
                  ? 'border-b border-[var(--ink-seal)] text-[var(--ink-charcoal)]'
                  : 'text-[var(--ink-faint)] hover:text-[var(--ink-charcoal)]'
              }`}
            >
              {m.themesLight}
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('dark')}
              className={`pb-1 transition-colors ${
                previewMode === 'dark'
                  ? 'border-b border-[var(--ink-seal)] text-[var(--ink-charcoal)]'
                  : 'text-[var(--ink-faint)] hover:text-[var(--ink-charcoal)]'
              }`}
            >
              {m.themesDark}
            </button>
          </div>

          <span className="text-[var(--ink-line-strong)]">|</span>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="pb-1 text-[var(--ink-indigo)] transition-opacity hover:opacity-75"
          >
            {expanded
              ? m.themesCollapse
              : formatMessage(m.themesExpand, { count: THEMES.length })}
          </button>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-stretch gap-2">
        {visibleThemes.map((t) => {
          const p = t.preview[previewMode];
          const active = t.id === themeId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              className={`group flex min-w-[74px] flex-1 basis-[74px] flex-col justify-between border px-2.5 py-3 text-left transition-colors ${
                active
                  ? 'border-[var(--ink-seal)] bg-[var(--ink-surface)]'
                  : 'border-[var(--ink-line)] bg-[var(--ink-surface)]/65 hover:border-[var(--ink-line-strong)] hover:bg-[var(--ink-surface)]'
              }`}
            >
              <div
                className="flex h-7 w-full items-center justify-between border px-1.5"
                style={{
                  backgroundColor: p.background,
                  borderColor: p.border,
                }}
              >
                <span
                  className="h-3.5 w-1.5"
                  style={{ backgroundColor: p.sidebar }}
                />
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: p.primary }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-1">
                <span className="truncate font-ink text-xs tracking-wider text-[var(--ink-charcoal)]">
                  {t.name}
                </span>
                {active && (
                  <span className="size-1.5 shrink-0 bg-[var(--ink-seal)]" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
        <div className="flex items-center gap-2.5">
          <span className="ink-seal px-1.5 py-0.5 font-ink text-[10px]">
            {m.themesSelected}
          </span>
          <span className="font-ink font-semibold tracking-wider text-[var(--ink-charcoal)]">
            {current.name}
          </span>
          <span className="text-[var(--ink-faint)]">·</span>
          <span>{current.description}</span>
        </div>
        <span className="font-ink text-[11px] tracking-wider text-[var(--ink-faint)]">
          {m.themesAiHint}
        </span>
      </div>

      <div className="mt-5">
        <RealAppEmbed
          variant="ink"
          locale={locale}
          embedMode="full"
          scene="articles"
          themeId={themeId}
          mode={previewMode}
          clickToInteract
          height={640}
          title={formatMessage(m.themesPreviewTitle, { name: current.name })}
        />
      </div>
    </section>
  );
}
