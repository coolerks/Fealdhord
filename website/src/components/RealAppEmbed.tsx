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
import themesData from '@/data/builtin-themes.json';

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

const SCENE_TABS: { id: DemoScene; label: string }[] = [
  { id: 'today', label: '今天' },
  { id: 'category', label: '分类概览' },
  { id: 'reader', label: '阅读器' },
  { id: 'chat', label: 'AI 助手' },
  { id: 'settings', label: '设置' },
];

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
  /** default：文档页标准外栏；riso：官网孔版画册展框 */
  variant?: 'default' | 'riso';
  showBottomBar?: boolean;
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
  title = '折栈',
  variant = 'default',
  showBottomBar = true,
}: RealAppEmbedProps) {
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
    if (variant !== 'riso' || propMode !== undefined) return;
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
  }, [variant, propMode]);

  const isRiso = variant === 'riso';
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

  if (isRiso) {
    return (
      <div ref={wrapperRef} className="not-prose">
        <div className="riso-frame overflow-hidden rounded-[22px] p-2 sm:p-3">
          <div
            ref={fullscreenRef}
            className={
              isFullscreen
                ? 'relative flex h-screen w-screen flex-col overflow-hidden bg-fd-background'
                : 'relative overflow-hidden rounded-[14px] border border-[var(--riso-line)] bg-fd-card shadow-sm'
            }
            style={isFullscreen ? undefined : { height }}
          >
            {shouldRenderIframe ? (
              <>
                <iframe
                  key={iframeKey}
                  ref={iframeRef}
                  src={iframeSrc}
                  title={title}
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
                    className="group absolute inset-0 z-10 flex items-end justify-end bg-transparent p-4 transition hover:bg-black/[0.015] dark:hover:bg-white/[0.015]"
                    aria-label="点击开始与真实界面交互"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--riso-ink)] bg-[var(--riso-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--riso-ink)] shadow-[3px_3px_0_0_var(--riso-yellow)] transition group-hover:-translate-x-px group-hover:-translate-y-px">
                      <MousePointerClick className="size-3.5 text-[var(--riso-blue)]" />
                      点击操作真实界面
                    </span>
                  </button>
                )}
                {isFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      void toggleFullscreen();
                    }}
                    className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-1.5 rounded-xl border border-fd-border bg-fd-background/95 px-3.5 py-2 text-xs font-medium text-fd-foreground shadow-lg backdrop-blur transition hover:bg-fd-muted"
                    title="退出全屏（Esc）"
                  >
                    <Minimize2 className="size-3.5" />
                    退出全屏
                  </button>
                )}
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[var(--riso-surface)] text-xs text-[var(--riso-faint)]">
                正在载入折栈真实界面…
              </div>
            )}
          </div>

          {showBottomBar && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1.5 pb-0.5 text-xs">
              <div className="flex flex-wrap items-center gap-1">
                {showSceneTabs ? (
                  SCENE_TABS.map((t) => {
                    const active = scene === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setScene(t.id);
                          setInteractive(true);
                        }}
                        className={`rounded-lg px-3 py-1 font-medium transition ${
                          active
                            ? 'border border-[var(--riso-ink)] bg-[var(--riso-surface)] text-[var(--riso-ink)] shadow-[2px_2px_0_0_var(--riso-yellow)]'
                            : 'text-[var(--riso-muted)] hover:text-[var(--riso-ink)]'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })
                ) : (
                  <div className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-[var(--riso-faint)] uppercase">
                    <span className="size-1.5 rounded-full bg-[var(--riso-blue)]" />
                    <span>INTERACTIVE · {title}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {propMode === undefined && (
                  <button
                    type="button"
                    onClick={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--riso-muted)] transition hover:bg-[var(--riso-surface)] hover:text-[var(--riso-ink)]"
                    title="切换窗口浅色/深色"
                  >
                    {mode === 'light' ? (
                      <>
                        <Moon className="size-3" />
                        <span>深色</span>
                      </>
                    ) : (
                      <>
                        <Sun className="size-3" />
                        <span>浅色</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void toggleFullscreen();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--riso-muted)] transition hover:bg-[var(--riso-surface)] hover:text-[var(--riso-ink)]"
                  title="全屏体验真实界面"
                >
                  <Maximize2 className="size-3" />
                  <span>全屏</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 文档页 default 模式保持原样
  return (
    <div ref={wrapperRef} className="not-prose my-6">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {showSceneTabs ? (
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-fd-border/80 bg-fd-card/80 p-1 text-xs shadow-2xs backdrop-blur">
              {SCENE_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setScene(t.id);
                    setInteractive(true);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    scene === t.id
                      ? 'bg-fd-primary text-fd-primary-foreground shadow-xs'
                      : 'text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs font-medium text-fd-muted-foreground">{title}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-fd-border/80 bg-fd-card/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('light')}
              className={`inline-flex items-center rounded-md px-2 py-1 transition ${
                mode === 'light'
                  ? 'bg-fd-muted text-fd-foreground shadow-xs'
                  : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
              aria-label="浅色模式"
              title="浅色模式"
            >
              <Sun className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMode('dark')}
              className={`inline-flex items-center rounded-md px-2 py-1 transition ${
                mode === 'dark'
                  ? 'bg-fd-muted text-fd-foreground shadow-xs'
                  : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
              aria-label="深色模式"
              title="深色模式"
            >
              <Moon className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center rounded-lg border border-fd-border/80 bg-fd-card/80 p-1.5 text-fd-muted-foreground transition hover:bg-fd-muted hover:text-fd-foreground"
            title="重置演示状态"
            aria-label="重置演示状态"
          >
            <RotateCcw className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              void toggleFullscreen();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-fd-border/80 bg-fd-card/80 px-2.5 py-1 text-xs font-medium text-fd-muted-foreground transition hover:bg-fd-muted hover:text-fd-foreground"
            title="进入浏览器全屏体验"
          >
            <Maximize2 className="size-3.5" />
            <span className="hidden sm:inline">全屏体验</span>
          </button>
        </div>
      </div>

      {showThemePicker && (
        <div className="mb-2.5 grid grid-cols-3 gap-1.5 rounded-xl border border-fd-border/80 bg-fd-card/70 p-2 sm:grid-cols-6">
          {THEMES.map((t) => {
            const p = t.preview[mode];
            const active = themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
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
            : initialEmbedMode === 'full'
              ? 'relative overflow-hidden rounded-2xl border border-fd-border/90 bg-fd-card shadow-[0_20px_55px_-16px_rgba(0,0,0,0.18)] dark:shadow-[0_26px_65px_-16px_rgba(0,0,0,0.58)]'
              : 'relative overflow-hidden rounded-2xl border border-fd-border/90 bg-fd-card shadow-sm'
        }
        style={isFullscreen ? undefined : { height }}
      >
        {shouldRenderIframe ? (
          <>
            <iframe
              key={iframeKey}
              ref={iframeRef}
              src={iframeSrc}
              title={title}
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
                className="group absolute inset-0 z-10 flex items-end justify-end bg-transparent p-4 transition hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                aria-label="点击开始与真实界面交互"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/95 px-3 py-1.5 text-xs font-medium text-fd-foreground shadow-md backdrop-blur transition group-hover:scale-[1.02]">
                  <MousePointerClick className="size-3.5 text-fd-primary" />
                  点击开始交互
                </span>
              </button>
            )}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => {
                  void toggleFullscreen();
                }}
                className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/90 px-3 py-1.5 text-xs font-medium text-fd-foreground shadow-lg backdrop-blur transition hover:bg-fd-muted"
                title="退出全屏（Esc）"
              >
                <Minimize2 className="size-3.5" />
                退出全屏
              </button>
            )}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-fd-muted/20 text-xs text-fd-muted-foreground">
            正在加载折栈真实界面…
          </div>
        )}
      </div>
    </div>
  );
}
