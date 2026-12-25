'use client';

import { useState } from 'react';
import { RealAppEmbed, type DemoScene, type TodayStyle } from '@/components/RealAppEmbed';
import {
  RisoAIArt,
  RisoCategoryArt,
  RisoReaderArt,
  RisoTodayArt,
} from '@/components/RisoIllustrations';

interface WorkflowStep {
  num: string;
  id: string;
  title: string;
  subtitle: string;
  scene: DemoScene;
  todayStyle?: TodayStyle;
  Art: typeof RisoTodayArt;
  desc: string;
  details: string[];
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    num: '01',
    id: 'today',
    title: 'Today 每日阅读台',
    subtitle: '每天打开的第一屏',
    scene: 'today',
    todayStyle: 'editorial',
    Art: RisoTodayArt,
    desc: '自动聚合今日精选、低频宝藏源上新、稍后读库存与阅读节奏，在工作台、报刊、杂志与聚焦 4 种风格间自由切换。',
    details: ['无需 AI 也能按规则筛选精选', '支持日历回溯任意历史日期', '一键导出 Markdown 日报'],
  },
  {
    num: '02',
    id: 'category',
    title: '分类与订阅概览',
    subtitle: '先看全局，再挑精读',
    scene: 'category',
    Art: RisoCategoryArt,
    desc: '点开任意分类或订阅源时，呈现近期综述、核心议题标签、发文分布与你的历史批注，点击文章原地抽屉打开。',
    details: ['智能近期范围自动补齐文章', '内置 40 幅国风与自然插画头图', '随时切回列表或瀑布流浏览'],
  },
  {
    num: '03',
    id: 'reader',
    title: '沉浸阅读与双语批注',
    subtitle: '把好文章真正读透',
    scene: 'reader',
    Art: RisoReaderArt,
    desc: '遇到只给摘要的源一键抓取完整正文；内置 9 种免费与 AI 双语对照翻译，在原文或译文上划词即可高亮批注。',
    details: ['右侧刻度大纲便于长文跳转', '支持系统字体搜索与精细排版', '可导出 Markdown / 单文件 HTML / PDF'],
  },
  {
    num: '04',
    id: 'chat',
    title: 'AI 助手与生成式 UI',
    subtitle: '不止对话，更是工作流',
    scene: 'chat',
    Art: RisoAIArt,
    desc: 'AI 回复可在本地直接渲染评分卡、8 类图表与交互表单；支持全网找源订阅、批量导入历史文章与定时推送早报。',
    details: ['47 个离线生成式 UI 组件', '所有写操作均经明确审批确认', '支持微信 / 飞书 / 钉钉 / Telegram 等 9 平台'],
  },
];

export function FeatureShowcase() {
  const [activeId, setActiveId] = useState<string>('today');
  const active = WORKFLOW_STEPS.find((s) => s.id === activeId) ?? WORKFLOW_STEPS[0];

  return (
    <section
      id="workflow"
      className="mx-auto w-full max-w-[1240px] border-t border-[var(--riso-line)] px-5 py-24 sm:px-8 sm:py-28"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--riso-blue)] uppercase">
            <span className="size-2 rounded-full bg-[var(--riso-yellow)] ring-1 ring-[var(--riso-ink)]" />
            <span>01 · WORKFLOW</span>
          </div>
          <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-[-0.035em] text-[var(--riso-ink)] sm:text-5xl sm:leading-[1.12]">
            从订阅到精读，
            <br className="hidden sm:inline" />
            顺手在<span className="riso-highlight">一处</span>完成。
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="text-sm leading-relaxed text-[var(--riso-muted)] sm:text-[15px]">
            无需在阅读器、网页翻译、剪藏笔记与 AI 对话之间反复切换。点选左侧任意环节，右侧真实桌面界面即时联动。
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-7 lg:grid-cols-12 lg:items-start lg:gap-9">
        {/* 左侧 4 列：带定制孔版插画的章节手风琴 */}
        <div
          role="tablist"
          aria-label="核心工作流"
          className="flex flex-col gap-3 lg:col-span-4"
        >
          {WORKFLOW_STEPS.map((step) => {
            const selected = step.id === active.id;
            const ArtComp = step.Art;
            return (
              <div
                key={step.id}
                className={`rounded-2xl transition ${
                  selected
                    ? 'riso-card border-[var(--riso-ink)] shadow-[4px_4px_0_0_var(--riso-blue-soft)]'
                    : 'border border-[var(--riso-line)] bg-[var(--riso-surface)]/60 hover:border-[var(--riso-line-strong)] hover:bg-[var(--riso-surface)]'
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(step.id)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold ${
                        selected
                          ? 'border-[var(--riso-ink)] bg-[var(--riso-yellow)] text-[#131722]'
                          : 'border-[var(--riso-line)] bg-[var(--riso-paper)] text-[var(--riso-faint)]'
                      }`}
                    >
                      {step.num}
                    </span>
                    <div>
                      <div className="text-[15px] font-bold tracking-tight text-[var(--riso-ink)]">
                        {step.title}
                      </div>
                      {!selected && (
                        <div className="mt-0.5 text-xs text-[var(--riso-faint)]">
                          {step.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                </button>

                {selected && (
                  <div className="px-4 pb-5">
                    <div className="mb-3.5 overflow-hidden rounded-xl border border-[var(--riso-line)] bg-[var(--riso-paper)]/85 px-2 pt-2 pb-1">
                      <ArtComp className="h-[108px] w-full" />
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--riso-muted)]">
                      {step.desc}
                    </p>
                    <ul className="mt-3.5 space-y-1.5">
                      {step.details.map((d) => (
                        <li
                          key={d}
                          className="flex items-center gap-2 text-xs font-medium text-[var(--riso-ink)]/85"
                        >
                          <span className="size-1.5 shrink-0 rounded-full bg-[var(--riso-green)]" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 右侧 8 列：仅此处默认收起侧栏（panel 模式），把空间完整留给核心内容区 */}
        <div className="lg:col-span-8">
          <RealAppEmbed
            variant="riso"
            embedMode="panel"
            scene={active.scene}
            todayStyle={active.todayStyle ?? 'bento'}
            clickToInteract
            height={630}
            title={active.title}
          />
        </div>
      </div>
    </section>
  );
}
