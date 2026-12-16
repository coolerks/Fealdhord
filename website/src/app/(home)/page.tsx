import Link from 'next/link';
import { ArrowRight, BookOpen, Download, Shield, Cpu, Globe, RefreshCw } from 'lucide-react';
import { ThemeShowcaseDemo } from '@/components/demos/ThemeShowcaseDemo';
import { TodayStylesDemo } from '@/components/demos/TodayStylesDemo';
import { ReaderHighlightDemo } from '@/components/demos/ReaderHighlightDemo';
import { OpenUIDemo } from '@/components/demos/OpenUIDemo';

const HIGHLIGHTS = [
  {
    icon: Shield,
    title: '本地优先与隐私可控',
    desc: 'SQLite + FTS5 全文索引、离线资产与系统钥匙串加密存储凭据，你的数据始终留在自己设备上。',
  },
  {
    icon: Cpu,
    title: '原生 AI 助手与 MCP 扩展',
    desc: '支持五维精选评估、定时 AI 会话、离线生成式 UI（50+ 组件）、工作区文件预览与 MCP / Skills 生态。',
  },
  {
    icon: Globe,
    title: '全局网络代理与多引擎翻译',
    desc: '内置 9 种机器与 AI 翻译引擎、流式双语对照，以及遵循系统/自定义的全局 HTTP 与 SOCKS5 代理。',
  },
  {
    icon: RefreshCw,
    title: '三渠道自动更新',
    desc: '支持 Stable / Beta / Alpha 三渠道切换、自定义更新源域名与 SHA-256 校验，发版即达。',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-14 sm:px-6">
      {/* Hero */}
      <section className="flex flex-col items-center text-center">
        <img
          src="/appicon.png"
          alt="折栈 Fealdhord"
          className="mb-5 size-16 rounded-2xl shadow-sm"
        />
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          本地优先的 AI 驱动 RSS 阅读工作台
        </h1>
        <p className="mt-4 max-w-2xl text-base text-fd-muted-foreground sm:text-lg">
          把每日订阅精选、沉浸双语阅读、18 套美学主题与离线生成式 UI 融合在一个跨平台桌面应用中。
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/download"
            className="inline-flex items-center gap-2 rounded-xl bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground shadow-xs transition hover:opacity-90"
          >
            <Download className="size-4" />
            立即下载
          </Link>
          <Link
            href="/docs"
            className="inline-flex items-center gap-2 rounded-xl border border-fd-border bg-fd-card px-5 py-2.5 text-sm font-medium transition hover:bg-fd-muted"
          >
            <BookOpen className="size-4" />
            阅读文档
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>

      {/* 核心能力卡片 */}
      <section className="mt-16 grid gap-4 sm:grid-cols-2">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-fd-border bg-fd-card p-5">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary">
                  <Icon className="size-4" />
                </div>
                <h2 className="text-sm font-semibold">{item.title}</h2>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-fd-muted-foreground">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* 交互式展区 1：18 套内置主题 */}
      <section className="mt-20">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">18 套内置主题，实时切换体验</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              从素笺、瓷韵到电子墨水与瑞士主义，每套均含浅/深双模式完整设计令牌。点击下方直接体验。
            </p>
          </div>
          <Link href="/docs/themes" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            查看主题文档 →
          </Link>
        </div>
        <ThemeShowcaseDemo />
      </section>

      {/* 交互式展区 2：Today 每日阅读台 */}
      <section className="mt-16">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Today 每日阅读台 · 4 种视图风格</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              跨全库聚合高分精选、低频宝藏源上新、跨源同题与 AI 简报，一键切换工作台与报刊头版。
            </p>
          </div>
          <Link href="/docs/today" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            查看 Today 文档 →
          </Link>
        </div>
        <TodayStylesDemo />
      </section>

      {/* 交互式展区 3：双语阅读器与划词高亮 */}
      <section className="mt-16">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">沉浸阅读器、双语对照与划词批注</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              9 种翻译引擎流式对照，支持 W3C 双锚点高亮、选中文字即时追问 AI 与多格式导出。
            </p>
          </div>
          <Link href="/docs/reader" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            查看阅读器文档 →
          </Link>
        </div>
        <ReaderHighlightDemo />
      </section>

      {/* 交互式展区 4：AI 生成式 UI */}
      <section className="mt-16">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">离线生成式 UI 与五维精选评估</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              AI 回复可直接渲染图表、文章卡片、评分拆解与交互表单，工具调用受权限审批保护。
            </p>
          </div>
          <Link href="/docs/ai-assistant" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            查看 AI 助手文档 →
          </Link>
        </div>
        <OpenUIDemo />
      </section>
    </main>
  );
}
