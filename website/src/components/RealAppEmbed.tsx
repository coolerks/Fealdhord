'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { Maximize2, Minimize2, Moon, Play, RotateCcw, Sun, MousePointerClick } from 'lucide-react';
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
  { id: 'chat', label: 'AI 与 OpenUI' },
  { id: 'settings', label: '设置' },
];

export interface RealAppEmbedProps {
  scene?: DemoScene;
  embedMode?: 'full' | 'panel';
  todayStyle?: TodayStyle;
  settingsTab?: string;
  initialTheme?: string;
  initialMode?: 'light' | 'dark';
  height?: number;
  eager?: boolean;
  showSceneTabs?: boolean;
  showThemePicker?: boolean;
  clickToInteract?: boolean;
  clickToLoad?: boolean;
  title?: string;
}

export function RealAppEmbed({
  scene: initialScene = 'today',
  embedMode: initialEmbedMode = 'panel',
  todayStyle: initialTodayStyle = 'bento',
  settingsTab,
  initialTheme = 'default',
  initialMode = 'light',
  height = 640,
  eager = false,
  showSceneTabs = false,
  showThemePicker = false,
  clickToInteract = false,
  clickToLoad = false,
  title = '折栈',
}: RealAppEmbedProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(eager && !clickToLoad);
  const [loadedByUser, setLoadedByUser] = useState(!clickToLoad);
  const [scene, setScene] = useState<DemoScene>(initialScene);
  const [themeId, setThemeId] = useState(initialTheme);
  const [mode, setMode] = useState<'light' | 'dark'>(initialMode);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [interactive, setInteractive] = useState(!clickToInteract);

  const isWindowMode = initialEmbedMode === 'full' || isFullscreen;
  const shouldRenderIframe = visible && loadedByUser;

  useEffect(() => {
    if (clickToLoad || eager || visible) return;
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

  // 监听来自 iframe 内置 macOS 绿灯的全屏切换请求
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

  // 与沙箱内应用实时同步场景、主题与浅深色
  useEffect(() => {
    if (!visible) return;
    const send = () => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type: 'fealdhord:demo-control',
          scene,
          embedMode: isWindowMode ? 'full' : 'panel',
          todayStyle: initialTodayStyle,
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
  }, [visible, scene, isWindowMode, initialTodayStyle, settingsTab, themeId, mode]);

  // 仅以初始参数和窗口/组件模式构造 src，主题/浅深色/场景切换均通过 postMessage 无刷新实时同步
  const queryParams = new URLSearchParams({
    demo: '1',
    scene: initialScene,
    todayStyle: initialTodayStyle,
    theme: initialTheme,
    mode: initialMode,
    ...(settingsTab ? { settingsTab } : {}),
    ...(!isWindowMode ? { widget: initialScene } : {}),
  }).toString();

  const iframeSrc = `/app-demo/index.html?${queryParams}#r=${reloadNonce}`;
  const iframeKey = `${isWindowMode ? 'win' : 'widget'}-${reloadNonce}`;

  return (
    <div ref={wrapperRef} className="not-prose my-6">
      {/* 外部轻量控制栏：独立于窗口/组件框之外，不伪造系统标题栏也不遮挡组件内部按钮 */}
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

      {/* 18 套真实主题切换栏（位于窗口外上方，不侵入应用内部） */}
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

      {/* 真实窗口 / 独立组件容器（全屏时直接铺满整个浏览器屏幕，仅展示折栈） */}
      <div
        ref={fullscreenRef}
        className={
          isFullscreen
            ? 'relative flex h-screen w-screen flex-col overflow-hidden bg-fd-background'
            : initialEmbedMode === 'full'
              ? 'relative overflow-hidden rounded-2xl border border-fd-border/90 bg-fd-card shadow-[0_20px_55px_-16px_rgba(0,0,0,0.18)] dark:shadow-[0_26px_65px_-16px_rgba(0,0,0,0.58)]'
              : 'relative overflow-hidden rounded-2xl border border-fd-border/90 bg-fd-card shadow-sm'
        }
        style={isFullscreen ? undefined : { height: shouldRenderIframe ? height : Math.min(height, 260) }}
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
                    // 忽略无分析环境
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
        ) : clickToLoad ? (
          <button
            type="button"
            onClick={() => {
              setVisible(true);
              setLoadedByUser(true);
              setInteractive(true);
              try {
                track('demo_interact', { scene, source: 'docs' });
              } catch {
                // 忽略无分析环境
              }
            }}
            className="group flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-fd-muted/30 to-fd-muted/60 px-6 text-center transition hover:from-fd-muted/40 hover:to-fd-muted/80"
          >
            <span className="inline-flex size-11 items-center justify-center rounded-full bg-fd-primary text-fd-primary-foreground shadow-sm transition group-hover:scale-105">
              <Play className="ml-0.5 size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-fd-foreground">点击加载「{title}」真实交互界面</p>
              <p className="mt-1 text-xs text-fd-muted-foreground">
                内置离线演示数据，可直接点击操作，无需安装客户端
              </p>
            </div>
          </button>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-fd-muted/20 text-xs text-fd-muted-foreground">
            正在加载折栈真实界面…
          </div>
        )}
      </div>
    </div>
  );
}
