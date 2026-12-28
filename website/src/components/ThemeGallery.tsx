'use client';

import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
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
  const [themeId, setThemeId] = useState<string>('builtin:editorial');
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
      className="mx-auto w-full max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[var(--fh-accent)]">
            {m.themesEyebrow}
          </p>
          <h2 className="font-editorial mt-2.5 text-3xl font-semibold tracking-[-0.02em] text-[var(--fh-ink)] sm:text-4xl">
            {m.themesHeading}
          </h2>
          <p className="mt-3 text-sm leading-[1.75] text-[var(--fh-muted)]">
            {m.themesSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-[var(--fh-border)] bg-[var(--fh-subtle)] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setPreviewMode('light')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
                previewMode === 'light'
                  ? 'bg-[var(--fh-surface)] text-[var(--fh-ink)] shadow-xs'
                  : 'text-[var(--fh-muted)] hover:text-[var(--fh-ink)]'
              }`}
            >
              <Sun className="size-3.5" />
              <span>{m.themesLight}</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('dark')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
                previewMode === 'dark'
                  ? 'bg-[var(--fh-surface)] text-[var(--fh-ink)] shadow-xs'
                  : 'text-[var(--fh-muted)] hover:text-[var(--fh-ink)]'
              }`}
            >
              <Moon className="size-3.5" />
              <span>{m.themesDark}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-lg border border-[var(--fh-border)] bg-[var(--fh-surface)] px-3 py-1.5 text-xs font-medium text-[var(--fh-ink-2)] transition-colors hover:bg-[var(--fh-subtle)] hover:text-[var(--fh-ink)]"
          >
            {expanded
              ? m.themesCollapse
              : formatMessage(m.themesExpand, { count: THEMES.length })}
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {visibleThemes.map((t) => {
          const p = t.preview[previewMode];
          const active = t.id === themeId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              className={`group flex flex-col justify-between rounded-xl border p-2 text-left transition-all ${
                active
                  ? 'border-[var(--fh-accent)] bg-[var(--fh-surface)] ring-2 ring-[var(--fh-accent-ring)]'
                  : 'border-[var(--fh-border)] bg-[var(--fh-surface)] hover:border-[var(--fh-border-strong)]'
              }`}
            >
              <div
                className="flex h-8 w-full items-center justify-between overflow-hidden rounded-md border px-1.5"
                style={{
                  backgroundColor: p.background,
                  borderColor: p.border,
                }}
              >
                <span
                  className="h-4 w-2 rounded-[2px]"
                  style={{ backgroundColor: p.sidebar }}
                />
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: p.primary }}
                />
              </div>

              <span className="mt-2 truncate text-[12px] font-medium text-[var(--fh-ink)]">
                {t.name}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--fh-muted)]">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[var(--fh-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--fh-accent)]">
            {m.themesSelected}
          </span>
          <span className="font-semibold text-[var(--fh-ink)]">{current.name}</span>
          <span className="text-[var(--fh-faint)]">·</span>
          <span>{current.description}</span>
        </div>
        <span className="text-[11.5px] text-[var(--fh-faint)]">{m.themesAiHint}</span>
      </div>

      <div className="mt-4">
        <RealAppEmbed
          variant="showcase"
          locale={locale}
          embedMode="full"
          scene="articles"
          themeId={themeId}
          mode={previewMode}
          clickToInteract
          height={620}
          title={formatMessage(m.themesPreviewTitle, { name: current.name })}
        />
      </div>
    </section>
  );
}
