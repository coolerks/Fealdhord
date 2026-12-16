'use client';

import { useState } from 'react';
import { Moon, Sun, Sparkles, BookOpen, Inbox, Star, Layers } from 'lucide-react';
import themesData from '@/data/builtin-themes.json';

interface Palette {
  background: string;
  sidebar: string;
  foreground: string;
  primary: string;
  titlebar: string;
  card: string;
  border: string;
  radius: string;
  borderWidth: string;
  shadow?: string;
  style?: string;
}

interface ThemeEntry {
  id: string;
  name: string;
  description: string;
  category: string;
  preview: {
    light: Palette;
    dark: Palette;
  };
}

const themes = themesData as ThemeEntry[];

export function ThemeShowcaseDemo() {
  const [selectedId, setSelectedId] = useState<string>(themes[1]?.id ?? themes[0]?.id ?? 'default');
  const [mode, setMode] = useState<'light' | 'dark'>('light');

  const active = themes.find((t) => t.id === selectedId) ?? themes[0];
  const palette = active.preview[mode];
  const isDark = mode === 'dark';

  return (
    <div className="not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{active.name}</span>
            <span className="rounded-full border border-fd-border px-2 py-0.5 text-[11px] text-fd-muted-foreground">
              {themes.length} 套内置主题
            </span>
          </div>
          <p className="mt-1 text-xs text-fd-muted-foreground">{active.description}</p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-fd-border bg-fd-muted/50 p-0.5">
          <button
            type="button"
            onClick={() => setMode('light')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              !isDark ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground hover:text-fd-foreground'
            }`}
          >
            <Sun className="size-3.5" />
            浅色
          </button>
          <button
            type="button"
            onClick={() => setMode('dark')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              isDark ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground hover:text-fd-foreground'
            }`}
          >
            <Moon className="size-3.5" />
            深色
          </button>
        </div>
      </div>

      {/* 模拟桌面应用实时预览窗口 */}
      <div
        className="overflow-hidden transition-all duration-300"
        style={{
          backgroundColor: palette.background,
          color: palette.foreground,
          borderRadius: palette.radius || '10px',
          border: `${palette.borderWidth || '1px'} solid ${palette.border}`,
          boxShadow: palette.shadow || '0 10px 30px rgba(0,0,0,0.08)',
        }}
      >
        {/* 顶栏 */}
        <div
          className="flex items-center justify-between px-4 py-2.5 text-xs transition-colors duration-300"
          style={{
            backgroundColor: palette.titlebar,
            borderBottom: `${palette.borderWidth || '1px'} solid ${palette.border}`,
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-red-400/80" />
            <span className="size-2.5 rounded-full bg-amber-400/80" />
            <span className="size-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 font-medium opacity-80">折栈 Fealdhord — {active.name}</span>
          </div>
          <span
            className="px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: palette.primary,
              color: isDark ? '#111111' : '#ffffff',
              borderRadius: palette.radius || '6px',
            }}
          >
            AI 简报已就绪
          </span>
        </div>

        {/* 主体：侧栏 + 内容区 */}
        <div className="grid min-h-[260px] grid-cols-1 sm:grid-cols-[180px_1fr]">
          <div
            className="hidden flex-col gap-1 p-3 text-xs sm:flex"
            style={{
              backgroundColor: palette.sidebar,
              borderRight: `${palette.borderWidth || '1px'} solid ${palette.border}`,
            }}
          >
            {[
              { icon: Sparkles, label: '今天 Today', count: '12', active: true },
              { icon: Inbox, label: '全部未读', count: '48', active: false },
              { icon: Star, label: '高分精选', count: '9', active: false },
              { icon: BookOpen, label: '稍后读', count: '5', active: false },
              { icon: Layers, label: '技术与架构', count: '21', active: false },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between px-2.5 py-1.5 transition"
                style={{
                  borderRadius: palette.radius || '6px',
                  backgroundColor: item.active ? `${palette.primary}1f` : 'transparent',
                  color: item.active ? palette.primary : palette.foreground,
                  fontWeight: item.active ? 600 : 400,
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <item.icon className="size-3.5" />
                  {item.label}
                </span>
                <span className="text-[11px] opacity-70 tabular-nums">{item.count}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {[
              {
                tag: '精选 9.4',
                source: 'Engineering Blog',
                title: '本地优先架构下的 SQLite 全文索引与增量同步实践',
                excerpt: '在离线桌面客户端中结合 FTS5、WAL 模式与异步队列实现毫秒级检索。',
              },
              {
                tag: '双语已译',
                source: 'Design Systems',
                title: '多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性',
                excerpt: '从表面层次、圆角、阴影到代码高亮联动的一体化主题包规范。',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="flex flex-col justify-between p-3.5 transition-all duration-300"
                style={{
                  backgroundColor: palette.card,
                  borderRadius: palette.radius || '8px',
                  border: `${palette.borderWidth || '1px'} solid ${palette.border}`,
                  boxShadow: palette.shadow,
                }}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="opacity-70">{card.source}</span>
                    <span
                      className="px-1.5 py-0.5 font-medium"
                      style={{
                        backgroundColor: `${palette.primary}1c`,
                        color: palette.primary,
                        borderRadius: palette.radius || '4px',
                      }}
                    >
                      {card.tag}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold leading-snug">{card.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-75">{card.excerpt}</p>
                </div>
                <div className="mt-3 flex items-center justify-between pt-2 text-[11px] opacity-70">
                  <span>约 6 分钟阅读</span>
                  <span style={{ color: palette.primary }} className="font-medium">
                    打开阅读 →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 主题选择器网格 */}
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {themes.map((t) => {
          const p = t.preview[mode];
          const isSelected = t.id === active.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`group flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                isSelected
                  ? 'border-fd-primary bg-fd-primary/10 font-semibold text-fd-foreground'
                  : 'border-fd-border bg-fd-background text-fd-muted-foreground hover:border-fd-foreground/30 hover:text-fd-foreground'
              }`}
            >
              <span
                className="size-3.5 shrink-0 rounded-full border"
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
    </div>
  );
}
