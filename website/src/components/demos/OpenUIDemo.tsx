'use client';

import { useState } from 'react';
import { Brain, ChevronDown, ChevronRight, Code2, Eye, Sparkles } from 'lucide-react';

const DIMENSIONS = [
  { label: '深度与洞见', score: 94 },
  { label: '信息增量', score: 91 },
  { label: '实用价值', score: 88 },
  { label: '表达清晰度', score: 90 },
  { label: '长期复读率', score: 86 },
];

const OPENUI_SOURCE = `BriefingCard(
  title: "跨平台阅读器架构演进",
  badge: "均衡精选 · 9.2",
  summary: "对比本地 SQLite 全文索引、流式翻译与零依赖前端组件复用方案。"
)
ScoreBreakdown(
  dimensions: [
    { label: "深度与洞见", score: 94 },
    { label: "信息增量", score: 91 },
    { label: "实用价值", score: 88 }
  ]
)`;

export function OpenUIDemo() {
  const [thinkingOpen, setThinkingOpen] = useState(false);
  const [view, setView] = useState<'preview' | 'source'>('preview');
  const [preset, setPreset] = useState<'balanced' | 'deep'>('balanced');

  const multiplier = preset === 'deep' ? 1.03 : 1;

  return (
    <div className="not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setThinkingOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-fd-border bg-fd-background px-2.5 py-1 text-xs text-fd-muted-foreground hover:text-fd-foreground"
        >
          <Brain className="size-3.5 text-fd-primary" />
          <span>思考过程（已调用 2 个本地工具）</span>
          {thinkingOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </button>

        <div className="inline-flex items-center gap-1 rounded-lg border border-fd-border bg-fd-muted/40 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setView('preview')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
              view === 'preview' ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground'
            }`}
          >
            <Eye className="size-3.5" />
            界面
          </button>
          <button
            type="button"
            onClick={() => setView('source')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
              view === 'source' ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground'
            }`}
          >
            <Code2 className="size-3.5" />
            OpenUI 源码
          </button>
        </div>
      </div>

      {thinkingOpen && (
        <div className="mb-4 rounded-xl border border-fd-border/70 bg-fd-muted/30 p-3 text-xs leading-relaxed text-fd-muted-foreground">
          <div>1. 调用 `article.list` 检索近 7 天高分文章（命中 14 篇，全部本地执行）。</div>
          <div>2. 调用 `assessment.get` 读取五维精选评分与信息增量理由，拼装离线 OpenUI 卡片输出。</div>
        </div>
      )}

      {view === 'preview' ? (
        <div className="rounded-xl border border-fd-border bg-fd-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <Sparkles className="size-4 text-fd-primary" />
              <span className="text-sm font-semibold">五维精选评估与简报卡片</span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-md border border-fd-border p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setPreset('balanced')}
                className={`rounded px-2 py-0.5 ${preset === 'balanced' ? 'bg-fd-primary text-fd-primary-foreground' : 'text-fd-muted-foreground'}`}
              >
                均衡精选
              </button>
              <button
                type="button"
                onClick={() => setPreset('deep')}
                className={`rounded px-2 py-0.5 ${preset === 'deep' ? 'bg-fd-primary text-fd-primary-foreground' : 'text-fd-muted-foreground'}`}
              >
                深度阅读
              </button>
            </div>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-fd-muted-foreground">
            离线生成式 UI 支持 50+ 内置组件（图表、对比矩阵、文章卡片、评分拆解与表单回发），全部由本地 React 组件安全渲染。
          </p>

          <div className="mt-4 space-y-2.5">
            {DIMENSIONS.map((d) => {
              const val = Math.min(99, Math.round(d.score * multiplier));
              return (
                <div key={d.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span>{d.label}</span>
                    <span className="font-mono text-fd-muted-foreground tabular-nums">{val} / 100</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-fd-muted">
                    <div
                      className="h-full rounded-full bg-fd-primary transition-all duration-300"
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <pre className="overflow-x-auto rounded-xl border border-fd-border bg-fd-background p-4 text-xs leading-relaxed text-fd-foreground">
          <code>{OPENUI_SOURCE}</code>
        </pre>
      )}
    </div>
  );
}
