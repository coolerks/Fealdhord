'use client';

import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Moon, RotateCcw, Sun, MousePointerClick } from 'lucide-react';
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
  title = '折栈',
}: RealAppEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(eager);
  const [scene, setScene] = useState<DemoScene>(initialScene);
  const [themeId, setThemeId] = useState(initialTheme);
  const [mode, setMode] = useState<'light' | 'dark'>(initialMode);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [interactive, setInteractive] = useState(!clickToInteract);

  const effectiveEmbedMode: 'full' | 'panel' = isFullscreen ? 'full' : initialEmbedMode;

  useEffect(() => {
    if (eager || visible) return;
    const el = containerRef.current;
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
      const active = document.fullscreenElement === containerRef.current;
      setIsFullscreen(active);
      if (active) setInteractive(true);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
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
  };

  useEffect(() => {
    if (!visible) return;
    const send = () => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type: 'fealdhord:demo-control',
          scene,
          embedMode: effectiveEmbedMode,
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
      if (event.data?.type === 'fealdhord:demo-ready') send();
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [visible, scene, effectiveEmbedMode, initialTodayStyle, settingsTab, themeId, mode]);

  const initialQuery = new URLSearchParams({
    demo: '1',
    embed: initialEmbedMode,
    scene: initialScene,
    todayStyle: initialTodayStyle,
    theme: initialTheme,
    mode: initialMode,
    ...(settingsTab ? { settingsTab } : {}),
  }).toString();

  const iframeSrc = `/app-demo/index.html?${initialQuery}#r=${reloadNonce}`;

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'not-prose flex h-screen w-screen flex-col overflow-hidden bg-fd-background'
          : 'not-prose my-6 overflow-hidden rounded-2xl border border-fd-border/90 bg-fd-card shadow-[0_18px_50px_-15px_rgba(0,0,0,0.16)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.55)]'
      }
    >
      {/* 仿真 macOS 窗口标题栏 */}
      <div
        className={`flex h-11 shrink-0 items-center justify-between gap-3 border-b border-fd-border/80 bg-fd-muted/60 px-3.5 backdrop-blur-md select-none ${
          isFullscreen ? '' : 'rounded-t-2xl'
        }`}
      >
        {/* 左上角 macOS 红绿灯 */}
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 rounded-full border border-[#e0443e]/80 bg-[#ff5f57]"
          />
          <span
            aria-hidden="true"
            className="size-3 rounded-full border border-[#dea123]/80 bg-[#febc2e]"
          />
          <button
            type="button"
            onClick={() => {
              void toggleFullscreen();
            }}
            title={isFullscreen ? '退出全屏' : '进入浏览器全屏预览'}
            aria-label={isFullscreen ? '退出全屏' : '进入浏览器全屏预览'}
            className="size-3 rounded-full border border-[#1aab29]/80 bg-[#28c840] transition hover:brightness-95"
          />
          {!showSceneTabs && (
            <span className="ml-2 truncate text-xs font-medium text-fd-muted-foreground">
              {title}
            </span>
          )}
        </div>

        {/* 中间场景快切胶囊（仅在首页旗舰窗口显示） */}
        {showSceneTabs && (
          <div className="hidden items-center gap-0.5 rounded-lg border border-fd-border/80 bg-fd-background/80 p-0.5 text-xs md:inline-flex">
            {SCENE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setScene(t.id);
                  setInteractive(true);
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  scene === t.id
                    ? 'bg-fd-primary text-fd-primary-foreground shadow-xs'
                    : 'text-fd-muted-foreground hover:text-fd-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* 右侧控制按钮 */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-fd-border/80 bg-fd-background/70 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('light')}
              className={`inline-flex items-center rounded-md px-2 py-1 ${
                mode === 'light'
                  ? 'bg-fd-muted text-fd-foreground shadow-xs'
                  : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
              aria-label="浅色模式"
            >
              <Sun className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMode('dark')}
              className={`inline-flex items-center rounded-md px-2 py-1 ${
                mode === 'dark'
                  ? 'bg-fd-muted text-fd-foreground shadow-xs'
                  : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
              aria-label="深色模式"
            >
              <Moon className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center rounded-lg border border-fd-border/80 bg-fd-background/70 p-1.5 text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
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
            className="inline-flex items-center gap-1 rounded-lg border border-fd-border/80 bg-fd-background/70 px-2 py-1 text-xs font-medium text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
            title={isFullscreen ? '退出全屏' : '全屏预览'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="size-3.5" />
                <span className="hidden sm:inline">退出全屏</span>
              </>
            ) : (
              <>
                <Maximize2 className="size-3.5" />
                <span className="hidden sm:inline">全屏体验</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 18 套真实主题切换栏 */}
      {showThemePicker && (
        <div className="grid grid-cols-3 gap-1.5 border-b border-fd-border/70 bg-fd-muted/30 p-2.5 sm:grid-cols-6">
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

      {/* 真实折栈桌面应用内容区 */}
      <div
        className={
          isFullscreen
            ? 'relative min-h-0 flex-1 bg-fd-background'
            : 'relative bg-fd-background'
        }
        style={isFullscreen ? undefined : { height: `${height}px` }}
      >
        {visible ? (
          <>
            <iframe
              key={reloadNonce}
              ref={iframeRef}
              src={iframeSrc}
              title={title}
              className={`block size-full border-0 ${interactive ? '' : 'pointer-events-none'}`}
            />
            {!interactive && (
              <button
                type="button"
                onClick={() => setInteractive(true)}
                className="group absolute inset-0 flex items-end justify-end bg-transparent p-4 transition hover:bg-black/[0.02]"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-background/95 px-3.5 py-1.5 text-xs font-medium text-fd-foreground shadow-md backdrop-blur transition group-hover:scale-[1.02]">
                  <MousePointerClick className="size-3.5 text-fd-primary" />
                  点击进入交互（不抢占外层滚动）
                </span>
              </button>
            )}
          </>
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-fd-muted-foreground">
            正在加载折栈真实界面…
          </div>
        )}
      </div>
    </div>
  );
}
