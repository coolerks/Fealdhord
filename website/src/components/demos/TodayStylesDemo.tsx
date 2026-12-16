'use client';

import { useState } from 'react';
import {
  LayoutGrid,
  Newspaper,
  ListChecks,
  Sparkles,
  CheckCircle2,
  Circle,
  Flame,
  Clock,
  Layers,
} from 'lucide-react';

type TodayStyle = 'bento' | 'editorial' | 'digest' | 'focus';

interface DemoItem {
  id: string;
  title: string;
  source: string;
  score: number;
  minutes: number;
  cluster?: string;
  summary: string;
}

const INITIAL_ITEMS: DemoItem[] = [
  {
    id: '1',
    title: 'Wails v3 桌面架构演进：多窗口、原生菜单与 WebView 性能调优',
    source: 'Go Weekly',
    score: 9.5,
    minutes: 7,
    cluster: '桌面端跨平台架构',
    summary: '梳理 Go 与现代前端在桌面端混合渲染中的事件通信与冷启动优化方案。',
  },
  {
    id: '2',
    title: '跨源同题追踪：2026 年本地推理模型与端侧 Agent 工具链进展',
    source: '3 个订阅源报道',
    score: 9.1,
    minutes: 5,
    cluster: '端侧 AI 工作流',
    summary: '综合三家技术博客视角，对比上下文压缩、工具审批与结构化输出表现。',
  },
  {
    id: '3',
    title: '低频宝藏源上新：用极简排版做一份耐看十年的个人数字刊物',
    source: 'Typography Notes · 42 天未更',
    score: 8.9,
    minutes: 4,
    summary: '从行长、字距与留白比例重新审视长文屏幕阅读体验。',
  },
];

const STYLE_OPTIONS: { id: TodayStyle; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'bento', label: 'Bento 工作台', icon: LayoutGrid },
  { id: 'editorial', label: '报刊头版', icon: Newspaper },
  { id: 'digest', label: '极简简报', icon: ListChecks },
  { id: 'focus', label: '聚焦清流', icon: Sparkles },
];

export function TodayStylesDemo() {
  const [style, setStyle] = useState<TodayStyle>('bento');
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [showPace, setShowPace] = useState(true);

  const toggleRead = (id: string) => {
    setReadIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const unreadCount = INITIAL_ITEMS.filter((i) => !readIds[i.id]).length;

  return (
    <div className="not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-fd-border bg-fd-muted/40 p-1">
          {STYLE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = style === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStyle(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-fd-background text-fd-foreground shadow-xs'
                    : 'text-fd-muted-foreground hover:text-fd-foreground'
                }`}
              >
                <Icon className="size-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-fd-muted-foreground">
          <input
            type="checkbox"
            checked={showPace}
            onChange={(e) => setShowPace(e.target.checked)}
            className="size-3.5 accent-fd-primary"
          />
          显示阅读节奏卡
        </label>
      </div>

      {/* Bento 工作台 */}
      {style === 'bento' && (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-fd-border bg-fd-background p-4 md:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold">今日高分精选</span>
              <span className="text-[11px] text-fd-muted-foreground">剩余 {unreadCount} 篇待读</span>
            </div>
            <div className="space-y-2.5">
              {INITIAL_ITEMS.map((item) => {
                const done = Boolean(readIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2.5 rounded-lg border border-fd-border/70 p-3 transition ${
                      done ? 'opacity-50' : 'hover:border-fd-foreground/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleRead(item.id)}
                      className="mt-0.5 text-fd-muted-foreground hover:text-fd-primary"
                      aria-label="切换已读"
                    >
                      {done ? <CheckCircle2 className="size-4 text-emerald-500" /> : <Circle className="size-4" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-fd-muted-foreground">
                        <span>{item.source}</span>
                        <span>·</span>
                        <span className="font-medium text-fd-foreground">{item.score} 分</span>
                      </div>
                      <p className={`mt-0.5 text-sm font-medium ${done ? 'line-through' : ''}`}>{item.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {showPace && (
              <div className="rounded-xl border border-fd-border bg-fd-background p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Flame className="size-3.5 text-amber-500" />
                  连续阅读 7 天
                </div>
                <div className="mt-3 grid grid-cols-7 gap-1">
                  {[3, 5, 4, 6, 2, 7, 5].map((v, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-sm bg-fd-primary/80"
                        style={{ height: `${v * 6}px`, opacity: 0.35 + v * 0.09 }}
                      />
                      <span className="text-[10px] text-fd-muted-foreground">D{i + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex-1 rounded-xl border border-fd-border bg-fd-background p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Layers className="size-3.5 text-fd-primary" />
                AI 今日简报
              </div>
              <p className="mt-2 text-xs leading-relaxed text-fd-muted-foreground">
                今日核心聚焦于「跨平台桌面端性能」与「端侧 AI 工作流」，其中 1 篇来自 42 天未更新的低频宝藏订阅源。
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 报刊头版 */}
      {style === 'editorial' && (
        <div className="rounded-xl border border-fd-border bg-fd-background p-5">
          <div className="border-b-2 border-fd-foreground/80 pb-2 text-center">
            <div className="text-[11px] tracking-[0.2em] text-fd-muted-foreground uppercase">THE FEALDHORD DAILY</div>
            <div className="mt-1 text-xl font-bold tracking-tight">折栈每日头版</div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2 md:border-r md:border-fd-border md:pr-4">
              <span className="text-[11px] font-semibold text-fd-primary">头版推荐 · {INITIAL_ITEMS[0].score} 分</span>
              <h4 className="mt-1 text-lg font-bold leading-snug">{INITIAL_ITEMS[0].title}</h4>
              <p className="mt-2 text-xs leading-relaxed text-fd-muted-foreground">{INITIAL_ITEMS[0].summary}</p>
            </div>
            <div className="space-y-3">
              {INITIAL_ITEMS.slice(1).map((item) => (
                <div key={item.id} className="border-b border-fd-border/60 pb-2.5 last:border-b-0">
                  <div className="text-[11px] text-fd-muted-foreground">{item.source}</div>
                  <div className="mt-0.5 text-xs font-semibold leading-snug">{item.title}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 极简简报 */}
      {style === 'digest' && (
        <div className="rounded-xl border border-fd-border bg-fd-background p-5">
          <div className="mb-3 flex items-center justify-between border-b border-fd-border pb-2 text-xs">
            <span className="font-semibold">今日三分钟速览</span>
            <span className="text-fd-muted-foreground">共 {INITIAL_ITEMS.length} 条 · 可导出 Markdown</span>
          </div>
          <ol className="space-y-2.5 text-xs">
            {INITIAL_ITEMS.map((item, idx) => (
              <li key={item.id} className="flex gap-2.5">
                <span className="font-mono text-fd-muted-foreground">0{idx + 1}</span>
                <div>
                  <span className="font-semibold text-fd-foreground">{item.title}</span>
                  <span className="ml-2 text-fd-muted-foreground">— {item.summary}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* 聚焦清流 */}
      {style === 'focus' && (
        <div className="mx-auto max-w-xl space-y-3 rounded-xl border border-fd-border bg-fd-background p-5">
          {INITIAL_ITEMS.map((item) => {
            const done = Boolean(readIds[item.id]);
            return (
              <div key={item.id} className="flex items-center justify-between gap-4 border-b border-fd-border/60 pb-3 last:border-b-0 last:pb-0">
                <div className={done ? 'opacity-45' : ''}>
                  <div className="text-sm font-medium">{item.title}</div>
                  <div className="mt-1 inline-flex items-center gap-2 text-[11px] text-fd-muted-foreground">
                    <span>{item.source}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {item.minutes} 分钟
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRead(item.id)}
                  className="shrink-0 rounded-md border border-fd-border px-2.5 py-1 text-xs hover:bg-fd-muted"
                >
                  {done ? '标为未读' : '已读'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
