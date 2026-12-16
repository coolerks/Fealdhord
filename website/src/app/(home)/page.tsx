import Link from 'next/link';
import { ArrowRight, BookOpen, Download } from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-12 sm:px-6">
      {/* Hero：直入真实可交互折栈桌面界面 */}
      <section className="flex flex-col items-center text-center">
        <img
          src="/appicon.png"
          alt="折栈 Fealdhord"
          className="mb-4 size-14 rounded-2xl shadow-sm"
        />
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
          折栈 · 本地优先的 AI 驱动 RSS 阅读工作台
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-fd-muted-foreground sm:text-base">
          下方即为折栈真实桌面应用界面（纯前端沙箱模式）——可直接切换 Today、阅读器、AI 助手、设置与 18 套内置主题体验。
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
            阅读完整文档
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <RealAppEmbed
          eager
          scene="today"
          todayStyle="bento"
          showSceneTabs
          height={720}
          title="折栈完整工作台"
        />
      </section>

      {/* 展区 1：18 套真实内置主题 */}
      <section className="mt-20">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">18 套内置主题，真实界面一键换肤</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              直接加载仓库内真实的主题 CSS 设计令牌，支持浅色与深色模式独立绑定与离线自定义主题包。
            </p>
          </div>
          <Link href="/docs/guides/themes" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            主题文档 →
          </Link>
        </div>
        <RealAppEmbed
          scene="articles"
          initialTheme="builtin:sujian"
          showThemePicker
          height={640}
          title="18 套真实主题实时切换"
        />
      </section>

      {/* 展区 2：Today 4 种视图风格 */}
      <section className="mt-20">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Today 每日阅读台 · 4 套视图风格</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              聚合每日高分精选、低频宝藏源上新、跨源同题与 AI 简报，支持 Bento、报刊头版、极简简报与聚焦清流实时切换。
            </p>
          </div>
          <Link href="/docs/guides/today" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            Today 文档 →
          </Link>
        </div>
        <RealAppEmbed
          scene="today"
          todayStyle="editorial"
          showTodayStyles
          height={660}
          title="Today 每日阅读台"
        />
      </section>

      {/* 展区 3：沉浸阅读器与批注 */}
      <section className="mt-20">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">沉浸阅读器、双语翻译与 W3C 双锚点批注</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              支持抽屉与全屏双模式、9 种翻译引擎流式对照、划词高亮批注与内嵌 AI 追问。
            </p>
          </div>
          <Link href="/docs/guides/reader-translate" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            阅读器文档 →
          </Link>
        </div>
        <RealAppEmbed
          scene="reader"
          height={660}
          title="真实阅读器界面"
        />
      </section>

      {/* 展区 4：AI 助手与离线生成式 UI */}
      <section className="mt-20">
        <div className="mb-2 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">AI 助手、离线生成式 UI 与全量设置</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              内置 50+ 离线 OpenUI 交互组件、工具权限审批、MCP 与 Skills 扩展、全局代理与三渠道自动更新。
            </p>
          </div>
          <Link href="/docs/guides/ai-assistant" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
            AI 助手文档 →
          </Link>
        </div>
        <RealAppEmbed
          scene="chat"
          height={660}
          title="AI 助手与离线生成式 UI"
        />
      </section>
    </main>
  );
}
