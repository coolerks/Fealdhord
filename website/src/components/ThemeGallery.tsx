'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Moon, Sun } from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import { RisoThemeArt } from '@/components/RisoIllustrations';
import themesData from '@/data/builtin-themes.json';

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
  'builtin:editorial',
  'builtin:eink',
  'builtin:sketch',
  'builtin:bauhaus',
  'builtin:brutalist',
  'builtin:fresh-breeze',
  'builtin:terminal',
];

export function ThemeGallery() {
  const [themeId, setThemeId] = useState<string>('builtin:sujian');
  const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light');
  const [expanded, setExpanded] = useState<boolean>(false);

  const visibleThemes = expanded
    ? THEMES
    : THEMES.filter((t) => FEATURED_IDS.includes(t.id));

  const current = THEMES.find((t) => t.id === themeId) ?? THEMES[0];

  return (
    <section
      id="themes"
      className="mx-auto w-full max-w-[1240px] border-t border-[var(--riso-line)] px-5 py-24 sm:px-8 sm:py-28"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--riso-blue)] uppercase">
            <span className="size-2 rounded-full bg-[var(--riso-green)] ring-1 ring-[var(--riso-ink)]" />
            <span>02 · AESTHETICS &amp; THEMES</span>
          </div>
          <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-[-0.035em] text-[var(--riso-ink)] sm:text-5xl sm:leading-[1.12]">
            18 套双模式主题，
            <br className="hidden sm:inline" />
            也能让 AI <span className="riso-highlight">现场定制</span>。
          </h2>
          <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[var(--riso-muted)] sm:text-[15px]">
            从宣纸素笺、手绘草图、包豪斯到电子墨水与终端，浅色与深色可分别搭配，也能直接向 AI 描述审美即时生成专属皮肤。
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5 lg:items-end">
          <RisoThemeArt className="hidden h-[96px] w-[144px] lg:block" />

          <div className="flex flex-wrap items-center gap-2">
            <div className="riso-card inline-flex rounded-xl p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPreviewMode('light')}
                className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 font-semibold transition ${
                  previewMode === 'light'
                    ? 'bg-[var(--riso-ink)] text-[var(--riso-bg)]'
                    : 'text-[var(--riso-muted)] hover:text-[var(--riso-ink)]'
                }`}
              >
                <Sun className="size-3.5" />
                浅色样册
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('dark')}
                className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 font-semibold transition ${
                  previewMode === 'dark'
                    ? 'bg-[var(--riso-ink)] text-[var(--riso-bg)]'
                    : 'text-[var(--riso-muted)] hover:text-[var(--riso-ink)]'
                }`}
              >
                <Moon className="size-3.5" />
                深色样册
              </button>
            </div>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="riso-card inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--riso-ink)] transition hover:-translate-y-0.5"
            >
              {expanded ? (
                <>
                  收起色票
                  <ChevronUp className="size-3.5" />
                </>
              ) : (
                <>
                  全部 {THEMES.length} 套
                  <ChevronDown className="size-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 实体色票样册 */}
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {visibleThemes.map((t) => {
          const p = t.preview[previewMode];
          const active = t.id === themeId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              className={`group flex flex-col overflow-hidden rounded-xl border-[1.25px] text-left transition ${
                active
                  ? 'border-[var(--riso-ink)] bg-[var(--riso-surface)] shadow-[3px_3px_0_0_var(--riso-blue)]'
                  : 'riso-card hover:-translate-y-0.5 hover:border-[var(--riso-ink)]/50'
              }`}
            >
              <div
                className="relative flex h-12 w-full items-end justify-between p-2"
                style={{ backgroundColor: p.background }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-3.5 border-r"
                  style={{
                    backgroundColor: p.sidebar,
                    borderColor: p.border,
                  }}
                />
                <span
                  className="ml-4 h-1.5 w-6 rounded-full opacity-35"
                  style={{ backgroundColor: p.foreground }}
                />
                <span
                  className="size-3.5 rounded-full border shadow-2xs"
                  style={{
                    backgroundColor: p.primary,
                    borderColor: p.border,
                  }}
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--riso-line)] px-2.5 py-2">
                <span className="truncate text-xs font-semibold text-[var(--riso-ink)]">
                  {t.name}
                </span>
                {active && (
                  <span className="size-1.5 shrink-0 rounded-full bg-[var(--riso-blue)]" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[var(--riso-muted)]">
        <span className="rounded border border-[var(--riso-ink)] bg-[var(--riso-yellow)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#131722] uppercase">
          PICKED
        </span>
        <span className="font-bold text-[var(--riso-ink)]">{current.name}</span>
        <span className="text-[var(--riso-faint)]">—</span>
        <span>{current.description}</span>
      </div>

      <div className="mt-4">
        <RealAppEmbed
          variant="riso"
          embedMode="full"
          scene="articles"
          themeId={themeId}
          mode={previewMode}
          clickToInteract
          height={640}
          title={`主题预览 · ${current.name}`}
        />
      </div>
    </section>
  );
}
