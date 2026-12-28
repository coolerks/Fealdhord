'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import {
  Maximize2,
  Minimize2,
  Moon,
  MousePointerClick,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import themesData from '@/data/builtin-themes.json';
import { localizeTheme } from '@/data/themes-i18n';
import { resolveLocale, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export type DemoScene =
  | 'today'
  | 'articles'
  | 'reader'
  | 'category'
  | 'chat'
  | 'settings'
  | 'notes';

export type TodayStyle = 'bento' | 'editorial' | 'digest' | 'focus';

interface ThemeMeta {
  id: string;
  name: string;
  description: string;
  preview: {
    light: { background: string; primary: string; border: string };
    dark: { background: string; primary: string; border: string };
  };
}

const THEMES = themesData as ThemeMeta[];

export interface RealAppEmbedProps {
  scene?: DemoScene;
  embedMode?: 'full' | 'panel';
  todayStyle?: TodayStyle;
  settingsTab?: string;
  initialTheme?: string;
  themeId?: string;
  initialMode?: 'light' | 'dark';
  mode?: 'light' | 'dark';
  height?: number;
  eager?: boolean;
  showSceneTabs?: boolean;
  showThemePicker?: boolean;
  clickToInteract?: boolean;
  clickToLoad?: boolean;
  title?: string;
  variant?: 'default' | 'showcase' | 'ink';
  showBottomBar?: boolean;
  locale?: Locale;
}

export function RealAppEmbed({
  scene: propScene = 'today',
  embedMode: initialEmbedMode = 'panel',
  todayStyle: propTodayStyle = 'bento',
  settingsTab,
  initialTheme = 'default',
  themeId: propThemeId,
  initialMode = 'light',
  mode: propMode,
  height = 640,
  eager = false,
  showSceneTabs = false,
  showThemePicker = false,
  clickToInteract = false,
  title,
  variant = 'default',
  showBottomBar = true,
  locale: propLocale,
}: RealAppEmbedProps) {
  const i18nCtx = useI18n();
  const locale = propLocale ?? resolveLocale(i18nCtx.locale);
  const m = getMessages(locale);
  const resolvedTitle = title ?? m.brandShort;

  const sceneTabs: { id: DemoScene; label: string }[] = [
    { id: 'today', label: m.embedTabToday },
    { id: 'category', label: m.embedTabCategory },
    { id: 'reader', label: m.embedTabReader },
    { id: 'chat', label: m.embedTabChat },
    { id: 'settings', label: m.embedTabSettings },
  ];

  const wrapperRef = useRef<HTMLDivElement>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const mountInitialRef = useRef({
    scene: propScene,
    todayStyle: propTodayStyle,
    theme: propThemeId ?? initialTheme,
    mode: propMode ?? initialMode,
  });

  const [visible, setVisible] = useState(eager);
  const [scene, setScene] = useState<DemoScene>(propScene);
  const [themeId, setThemeId] = useState(propThemeId ?? initialTheme);
  const [mode, setMode] = useState<'light' | 'dark'>(propMode ?? initialMode);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [interactive, setInteractive] = useState(!clickToInteract);

  const isShowcase = variant === 'showcase' || variant === 'ink';

  useEffect(() => {
    setScene(propScene);
  }, [propScene]);

  useEffect(() => {
    if (propThemeId !== undefined) setThemeId(propThemeId);
  }, [propThemeId]);

  useEffect(() => {
    if (propMode !== undefined) setMode(propMode);
  }, [propMode]);

  useEffect(() => {
    if (!isShowcase || propMode !== undefined) return;
    const syncSiteTheme = () => {
      setMode(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    };
    syncSiteTheme();
    const observer = new MutationObserver(syncSiteTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [isShowcase, propMode]);

  const isWindowMode = initialEmbedMode === 'full' || isFullscreen;
  const shouldRenderIframe = visible;

  useEffect(() => {
    if (eager || visible) return;
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, visible]);

  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === fullscreenRef.current;
      setIsFullscreen(active);
      if (active) setInteractive(true);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = fullscreenRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        setIsFullscreen((v) => !v);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === 'fealdhord:demo-toggle-fullscreen') {
        void toggleFullscreen();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [toggleFullscreen]);

  useEffect(() => {
    if (!visible) return;
    const send = () => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type: 'fealdhord:demo-control',
          scene,
          embedMode: isWindowMode ? 'full' : 'panel',
          todayStyle: propTodayStyle,
          settingsTab,
          themeId,
          mode,
        },
        '*',
      );
    };
    send();
    const onReady = (event: MessageEvent<{ type?: string }>) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === 'fealdhord:demo-ready') send();
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [visible, scene, isWindowMode, propTodayStyle, settingsTab, themeId, mode]);

  const queryParams = new URLSearchParams({
    demo: '1',
    scene: mountInitialRef.current.scene,
    todayStyle: mountInitialRef.current.todayStyle,
    theme: mountInitialRef.current.theme,
    mode: mountInitialRef.current.mode,
    ...(settingsTab ? { settingsTab } : {}),
    ...(!isWindowMode ? { widget: mountInitialRef.current.scene } : {}),
  }).toString();

  const iframeSrc = `/app-demo/index.html?${queryParams}#r=${reloadNonce}`;
  const iframeKey = `${isWindowMode ? 'win' : 'widget'}-${reloadNonce}`;

  if (isShowcase) {
    return (
      <div ref={wrapperRef} className="not-prose">
        <div className="fh-window-frame overflow-hidden">
          <div
            ref={fullscreenRef}
            className={
              isFullscreen
                ? `relative flex h-screen w-screen flex-col overflow-hidden ${mode === 'dark' ? 'bg-[#1c1c1f]' : 'bg-[#ebebee]'}`
                : `relative overflow-hidden ${mode === 'dark' ? 'bg-[#1c1c1f]' : 'bg-[#ebebee]'}`
            }
            style={isFullscreen ? undefined : { height }}
          >
            {shouldRenderIframe ? (
              <>
                <iframe
                  key={iframeKey}
                  ref={iframeRef}
                  src={iframeSrc}
                  title={resolvedTitle}
                  className="block h-full w-full border-0"
                  loading={eager ? 'eager' : 'lazy'}
                  allow="clipboard-write"
                />
                {!interactive && !isFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      setInteractive(true);
                      try {
                        track('demo_interact', { scene });
                      } catch {
                        // ignore
                      }
                    }}
                    className="group absolute inset-0 z-10 flex items-end justify-end bg-transparent p-4 transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.015]"
                    aria-label={m.embedInteractAria}
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fh-border-strong)] bg-[var(--fh-surface)]/95 px-3.5 py-1.5 text-xs font-medium text-[var(--fh-ink)] shadow-md backdrop-blur transition-all group-hover:border-[var(--fh-accent)] group-hover:text-[var(--fh-accent)]">
                      <MousePointerClick className="size-3.5 text-[var(--fh-accent)]" />
                      {m.embedInteractDefault}
                    </span>
                  </button>
                )}
                {isFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      void toggleFullscreen();
                    }}
                    className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/95 px-3.5 py-2 text-xs font-medium text-fd-foreground shadow-lg backdrop-blur transition-colors hover:bg-fd-muted"
                    title={m.embedExitFullscreenTitle}
                  >
                    <Minimize2 className="size-3.5" />
                    {m.embedExitFullscreen}
                  </button>
                )}
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[var(--fh-surface)] text-xs text-[var(--fh-faint)]">
                {m.embedLoadingDefault}
              </div>
            )}
          </div>

          {showBottomBar && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--fh-border)] bg-[var(--fh-subtle)]/65 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-1">
                {showSceneTabs ? (
                  sceneTabs.map((t) => {
                    const active = scene === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setScene(t.id);
                          setInteractive(true);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                          active
                            ? 'bg-[var(--fh-surface)] text-[var(--fh-ink)] shadow-xs ring-1 ring-[var(--fh-border-strong)]'
                            : 'text-[var(--fh-muted)] hover:bg-[var(--fh-surface)]/60 hover:text-[var(--fh-ink)]'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })
                ) : (
                  <span className="px-1 text-xs font-medium text-[var(--fh-muted)]">
                    {resolvedTitle}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--fh-muted)]">
                {propMode === undefined && (
                  <button
                    type="button"
                    onClick={() => setMode((cur) => (cur === 'light' ? 'dark' : 'light'))}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-[var(--fh-surface)] hover:text-[var(--fh-ink)]"
                    title={m.embedToggleThemeTitle}
                  >
                    {mode === 'light' ? (
                      <>
                        <Moon className="size-3.5" />
                        <span>{m.themesDark}</span>
                      </>
                    ) : (
                      <>
                        <Sun className="size-3.5" />
                        <span>{m.themesLight}</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void toggleFullscreen();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-[var(--fh-surface)] hover:text-[var(--fh-ink)]"
                  title={m.embedFullscreenTitle}
                >
                  <Maximize2 className="size-3.5" />
                  <span>{m.embedFullscreen}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="not-prose my-6">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {showSceneTabs ? (
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-fd-border/80 bg-fd-card/80 p-1 text-xs backdrop-blur">
              {sceneTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setScene(t.id);
                    setInteractive(true);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                    scene === t.id
                      ? 'bg-fd-primary text-fd-primary-foreground'
                      : 'text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs font-medium text-fd-muted-foreground">{resolvedTitle}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-fd-border/80 bg-fd-card/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('light')}
              className={`inline-flex items-center rounded-md px-2 py-1 transition-colors ${
                mode === 'light'
                  ? 'bg-fd-muted text-fd-foreground'
                  : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
              aria-label={m.embedLightMode}
              title={m.embedLightMode}
            >
              <Sun className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMode('dark')}
              className={`inline-flex items-center rounded-md px-2 py-1 transition-colors ${
                mode === 'dark'
                  ? 'bg-fd-muted text-fd-foreground'
                  : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
              aria-label={m.embedDarkMode}
              title={m.embedDarkMode}
            >
              <Moon className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center rounded-lg border border-fd-border/80 bg-fd-card/80 p-1.5 text-fd-muted-foreground transition-colors hover:bg-fd-muted hover:text-fd-foreground"
            title={m.embedResetDemo}
            aria-label={m.embedResetDemo}
          >
            <RotateCcw className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              void toggleFullscreen();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-fd-border/80 bg-fd-card/80 px-2.5 py-1 text-xs font-medium text-fd-muted-foreground transition-colors hover:bg-fd-muted hover:text-fd-foreground"
            title={m.embedFullscreenExpTitle}
          >
            <Maximize2 className="size-3.5" />
            <span className="hidden sm:inline">{m.embedFullscreenExp}</span>
          </button>
        </div>
      </div>

      {showThemePicker && (
        <div className="mb-2.5 grid grid-cols-3 gap-1.5 rounded-xl border border-fd-border/80 bg-fd-card/70 p-2 sm:grid-cols-6">
          {THEMES.map((raw) => {
            const t = localizeTheme(raw, locale);
            const p = t.preview[mode];
            const active = themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? 'border-fd-primary bg-fd-primary/10 font-semibold text-fd-foreground'
                    : 'border-fd-border/80 bg-fd-background text-fd-muted-foreground hover:border-fd-foreground/30 hover:text-fd-foreground'
                }`}
              >
                <span
                  className="size-3 shrink-0 rounded-full border"
                  style={{
                    background: `linear-gradient(135deg, ${p.background} 50%, ${p.primary} 50%)`,
                    borderColor: p.border,
                  }}
                />
                <span className="truncate">{t.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={fullscreenRef}
        className={
          isFullscreen
            ? 'relative flex h-screen w-screen flex-col overflow-hidden bg-fd-background'
            : 'relative overflow-hidden rounded-2xl border border-fd-border/90 bg-fd-card'
        }
        style={isFullscreen ? undefined : { height }}
      >
        {shouldRenderIframe ? (
          <>
            <iframe
              key={iframeKey}
              ref={iframeRef}
              src={iframeSrc}
              title={resolvedTitle}
              className="block h-full w-full border-0"
              loading={eager ? 'eager' : 'lazy'}
              allow="clipboard-write"
            />
            {!interactive && !isFullscreen && (
              <button
                type="button"
                onClick={() => {
                  setInteractive(true);
                  try {
                    track('demo_interact', { scene });
                  } catch {
                    // ignore
                  }
                }}
                className="group absolute inset-0 z-10 flex items-end justify-end bg-transparent p-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                aria-label={m.embedInteractAria}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/95 px-3 py-1.5 text-xs font-medium text-fd-foreground backdrop-blur transition-colors group-hover:bg-fd-muted">
                  <MousePointerClick className="size-3.5 text-fd-primary" />
                  {m.embedInteractDefault}
                </span>
              </button>
            )}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => {
                  void toggleFullscreen();
                }}
                className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/90 px-3 py-1.5 text-xs font-medium text-fd-foreground backdrop-blur transition-colors hover:bg-fd-muted"
                title={m.embedExitFullscreenTitle}
              >
                <Minimize2 className="size-3.5" />
                {m.embedExitFullscreen}
              </button>
            )}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-fd-muted/20 text-xs text-fd-muted-foreground">
            {m.embedLoadingDefault}
          </div>
        )}
      </div>
    </div>
  );
}
