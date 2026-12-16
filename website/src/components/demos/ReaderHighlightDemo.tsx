'use client';

import { useState } from 'react';
import { Highlighter, Languages, Sparkles, Type, Check } from 'lucide-react';

type TranslationMode = 'original' | 'bilingual' | 'translated';

interface HighlightNote {
  id: string;
  quote: string;
  color: string;
  note: string;
}

const PARAGRAPHS = [
  {
    id: 'p1',
    original:
      'Local-first software keeps your reading library, annotations, and search index directly on your device, so opening any article feels instantaneous even offline.',
    translated:
      '本地优先软件将你的阅读库、批注与全文检索索引直接保留在设备本地，即使离线也能毫秒级打开任意文章。',
  },
  {
    id: 'p2',
    original:
      'With streaming bilingual translation and W3C text-quote anchoring, every highlight remains attached to both the original paragraph and its translated counterpart.',
    translated:
      '结合流式双语对照翻译与 W3C 文本引用双锚点，每一条高亮都会同时稳固附着在原文段落与对应的译文段落上。',
  },
];

const HIGHLIGHT_COLORS = [
  { name: '琥珀黄', bg: 'rgba(251, 191, 36, 0.28)' },
  { name: '松石绿', bg: 'rgba(52, 211, 153, 0.26)' },
  { name: '雾蓝', bg: 'rgba(96, 165, 250, 0.26)' },
];

export function ReaderHighlightDemo() {
  const [mode, setMode] = useState<TranslationMode>('bilingual');
  const [fontSize, setFontSize] = useState<number>(15);
  const [selectedColor, setSelectedColor] = useState(HIGHLIGHT_COLORS[0].bg);
  const [selectionText, setSelectionText] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [notes, setNotes] = useState<HighlightNote[]>([
    {
      id: 'init-1',
      quote: '本地优先软件将你的阅读库、批注与全文检索索引直接保留在设备本地',
      color: HIGHLIGHT_COLORS[0].bg,
      note: '核心价值：数据归属本地 SQLite + FTS5。',
    },
  ]);

  const handleMouseUp = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 4) {
      setSelectionText(sel.slice(0, 120));
    }
  };

  const addHighlight = (quoteText?: string) => {
    const q = (quoteText || selectionText).trim();
    if (!q) return;
    setNotes((prev) => [
      {
        id: String(Date.now()),
        quote: q,
        color: selectedColor,
        note: '已保存至「笔记」视图，支持导出 Markdown。',
      },
      ...prev.slice(0, 3),
    ]);
    setSelectionText('');
  };

  const askAI = () => {
    const q = selectionText || 'W3C 文本引用双锚点';
    setAiReply(`AI 解释「${q.slice(0, 28)}${q.length > 28 ? '…' : ''}」：通过精确前缀/正文/后缀与偏移量双重定位，即使译文重排也能稳定找回高亮位置。`);
  };

  return (
    <div className="not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-6">
      {/* 顶栏控制条 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-fd-border pb-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-fd-border bg-fd-muted/40 p-0.5 text-xs">
          {(
            [
              { id: 'original', label: '原文' },
              { id: 'bilingual', label: '双语对照' },
              { id: 'translated', label: '纯译文' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                mode === tab.id ? 'bg-fd-background text-fd-foreground shadow-xs' : 'text-fd-muted-foreground hover:text-fd-foreground'
              }`}
            >
              {tab.id === 'bilingual' && <Languages className="size-3.5" />}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-fd-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Type className="size-3.5" />
            {fontSize}px
          </span>
          <input
            type="range"
            min={13}
            max={19}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="w-24 accent-fd-primary"
            aria-label="调节正文字号"
          />
          <div className="flex items-center gap-1">
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedColor(c.bg)}
                title={c.name}
                className="flex size-5 items-center justify-center rounded-full border border-fd-border"
                style={{ backgroundColor: c.bg }}
              >
                {selectedColor === c.bg && <Check className="size-3" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 划词悬浮工具栏 */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-fd-border bg-fd-muted/30 px-3 py-2 text-xs">
        <span className="text-fd-muted-foreground">
          {selectionText ? `已选中：「${selectionText.slice(0, 36)}${selectionText.length > 36 ? '…' : ''}」` : '试试在下方正文拖选任意文字，或点击右侧快捷操作'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => addHighlight(selectionText || '流式双语对照翻译与 W3C 文本引用双锚点')}
            className="inline-flex items-center gap-1 rounded-md border border-fd-border bg-fd-background px-2.5 py-1 font-medium hover:bg-fd-muted"
          >
            <Highlighter className="size-3.5 text-amber-500" />
            高亮批注
          </button>
          <button
            type="button"
            onClick={askAI}
            className="inline-flex items-center gap-1 rounded-md bg-fd-primary px-2.5 py-1 font-medium text-fd-primary-foreground hover:opacity-90"
          >
            <Sparkles className="size-3.5" />
            询问 AI
          </button>
        </div>
      </div>

      {/* 阅读器正文 */}
      <div
        onMouseUp={handleMouseUp}
        className="space-y-4 rounded-xl border border-fd-border bg-fd-background p-5 leading-relaxed"
        style={{ fontSize: `${fontSize}px` }}
      >
        {PARAGRAPHS.map((p) => (
          <div key={p.id} className="space-y-1.5">
            {(mode === 'original' || mode === 'bilingual') && (
              <p className="text-fd-foreground/90">{p.original}</p>
            )}
            {(mode === 'translated' || mode === 'bilingual') && (
              <p className={mode === 'bilingual' ? 'border-l-2 border-fd-primary/40 pl-3 text-fd-muted-foreground' : 'text-fd-foreground'}>
                {p.translated}
              </p>
            )}
          </div>
        ))}
      </div>

      {aiReply && (
        <div className="mt-3 rounded-xl border border-fd-primary/30 bg-fd-primary/5 px-3.5 py-2.5 text-xs leading-relaxed">
          {aiReply}
        </div>
      )}

      {/* 已保存的高亮列表 */}
      <div className="mt-4 space-y-2">
        {notes.map((n) => (
          <div key={n.id} className="rounded-lg border border-fd-border/70 bg-fd-background/60 px-3 py-2 text-xs">
            <span className="rounded px-1 py-0.5 font-medium" style={{ backgroundColor: n.color }}>
              {n.quote}
            </span>
            <p className="mt-1 text-fd-muted-foreground">{n.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
