'use client';

import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Moon, RotateCcw, Sun } from 'lucide-react';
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
  { id: 'today', label: '今天 Today' },
  { id: 'category', label: '分类概览' },
  { id: 'reader', label: '文章与阅读器' },
  { id: 'chat', label: 'AI 助手与 OpenUI' },
  { id: 'settings', label: '设置与主题' },
];

const TODAY_STYLES: { id: TodayStyle; label: string }[] = [
  { id: 'bento', label: 'Bento 工作台' },
  { id: 'editorial', label: '报刊头版' },
  { id: 'digest', label: '极简简报' },
  { id: 'focus', label: '聚焦清流' },
];

export interface RealAppEmbedProps {
  scene?: DemoScene;
  todayStyle?: TodayStyle;
  settingsTab?: string;
  initialTheme?: string;
  initialMode?: 'light' | 'dark';
  height?: number;
  eager?: boolean;
  showSceneTabs?: boolean;
  showTodayStyles?: boolean;
  showThemePicker?: boolean;
  title?: string;
}

export function RealAppEmbed({
  scene: initialScene = 'today',
  todayStyle: initialTodayStyle = 'bento',
  settingsTab,
  initialTheme = 'default',
  initialMode = 'light',
  height = 680,
  eager = false,
  showSceneTabs = false,
  showTodayStyles = false,
  showThemePicker = false,
  title = '折栈真实界面交互演示',
}: RealAppEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(eager);
  const [scene, setScene] = useState<DemoScene>(initialScene);
  const [todayStyle, setTodayStyle] = useState<TodayStyle>(initialTodayStyle);
  const [themeId, setThemeId] = useState(initialTheme);
  const [mode, setMode] = useState<'light' | 'dark'>(initialMode);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [expanded, setExpanded] = useState(false);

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
      { rootMargin: '320px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, visible]);

  // 实时通过 postMessage 同步场景、主题与浅/深色，无需重建 iframe
  useEffect(() => {
    if (!visible) return;
    const send = () => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type: 'fealdhord:demo-control',
          scene,
          todayStyle,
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
  }, [visible, scene, todayStyle, settingsTab, themeId, mode]);

  const initialQuery = new URLSearchParams({
    demo: '1',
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
        expanded
          ? 'not-prose fixed inset-4 z-50 flex flex-col rounded-2xl border border-fd-border bg-fd-card p-3 shadow-2xl'
          : 'not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-3 shadow-xs'
      }
    >
      {/* 顶部控制条 */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {showSceneTabs && (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-fd-border bg-fd-muted/40 p-0.5 text-xs">
              {SCENE_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setScene(t.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    scene === t.id
                      ? 'bg-fd-background text-fd-foreground shadow-xs'
                      : 'text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {showTodayStyles && (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-fd-border bg-fd-muted/40 p-0.5 text-xs">
              {TODAY_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setScene('today');
                    setTodayStyle(st.id);
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    todayStyle === st.id
                      ? 'bg-fd-background text-fd-foreground shadow-xs'
                      : 'text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}

          {!showSceneTabs && !showTodayStyles && (
            <span className="text-xs font-medium text-fd-muted-foreground">{title}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-fd-border bg-fd-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('light')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
                mode === 'light' ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground'
              }`}
              aria-label="浅色模式"
            >
              <Sun className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMode('dark')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
                mode === 'dark' ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground'
              }`}
              aria-label="深色模式"
            >
              <Moon className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-fd-border px-2 py-1 text-xs text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
            title="重置演示状态"
          >
            <RotateCcw className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-fd-border px-2 py-1 text-xs text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
            title={expanded ? '退出全屏' : '放大预览'}
          >
            {expanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </button>
        </div>
      </div>

      {/* 18 套真实主题切换栏 */}
      {showThemePicker && (
        <div className="mb-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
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
                    : 'border-fd-border bg-fd-background text-fd-muted-foreground hover:border-fd-foreground/30 hover:text-fd-foreground'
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

      {/* 真实折栈桌面应用 iframe */}
      <div
        className={
          expanded
            ? 'min-h-0 flex-1 overflow-hidden rounded-xl border border-fd-border bg-fd-background'
            : 'overflow-hidden rounded-xl border border-fd-border bg-fd-background'
        }
        style={expanded ? undefined : { height: `${height}px` }}
      >
        {visible ? (
          <iframe
            key={reloadNonce}
            ref={iframeRef}
            src={iframeSrc}
            title={title}
            className="block size-full border-0"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-fd-muted-foreground">
            正在加载真实折栈交互界面…
          </div>
        )}
      </div>
    </div>
  );
}
