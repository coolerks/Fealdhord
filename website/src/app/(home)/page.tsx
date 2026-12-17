import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Download,
  ExternalLink,
  Palette,
  Plug,
  Rss,
  Sparkles,
  Zap,
} from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import { AITestimonialMarquee } from '@/components/AITestimonialMarquee';
import releasesData from '@/data/releases.json';

const isPrerelease = !releasesData.channels?.stable;
const latestVersion =
  releasesData.channels?.stable ||
  releasesData.channels?.beta ||
  releasesData.channels?.alpha ||
  '0.1.0-alpha';

const CAPABILITIES = [
  {
    icon: Zap,
    title: '轻量快速，开源免费',
    desc: '安装包约 20MB，启动和翻页响应快。代码完全开源，无订阅费、无账号绑定，文章与批注只保存在你自己的电脑里。',
  },
  {
    icon: Sparkles,
    title: '细腻的交互与图标动效',
    desc: '页面切换、数字变化与图标反馈都有克制的过渡动画，操作更跟手；也可以随时在设置中调柔和或关闭。',
  },
  {
    icon: Palette,
    title: '18 套内置主题，支持 AI 生成',
    desc: '内置素笺、刊物、电子墨水等 18 套双模式主题，浅色与深色可分别搭配；也能直接描述偏好，让 AI 生成专属主题并一键应用。',
  },
  {
    icon: Rss,
    title: '补齐 RSS 的常见短板',
    desc: '找不到好源时，让 AI 按主题搜索并一键订阅；只提供摘要的源可自动抓取全文；也能借助内置 AI 批量导入某个博客的全部历史文章。',
  },
  {
    icon: Cpu,
    title: '生成式 UI 与内置工具',
    desc: 'AI 回复不只是纯文本，可在本地直接渲染评分卡、8 类图表、对比表与交互表单；支持检索文章、加订阅、定时发早报到微信、飞书、钉钉、Telegram 等 9 个平台。',
  },
  {
    icon: Plug,
    title: '开放 MCP，连接外部 Agent',
    desc: '开启内置 MCP 服务端并按分类或订阅签发令牌，让 Claude、Cursor 或其他外部 Agent 直接检索你收藏的文章与批注。',
  },
];

const softwareJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: '折栈 Fealdhord',
  applicationCategory: 'NewsApplication',
  operatingSystem: 'macOS, Windows, Linux',
  softwareVersion: latestVersion,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'CNY',
  },
  url: 'https://fealdhord.vercel.app',
  downloadUrl: 'https://fealdhord.vercel.app/download',
};

export default function HomePage() {
  return (
    <main className="relative overflow-hidden pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(120,119,198,0.12),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(120,119,198,0.18),transparent_65%)]"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6">
        {/* Hero */}
        <section className="flex flex-col items-center text-center">
          <Link
            href="/download"
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card/80 px-3.5 py-1 text-xs font-medium text-fd-muted-foreground backdrop-blur transition hover:border-fd-foreground/30 hover:text-fd-foreground"
          >
            <span
              className={`size-1.5 rounded-full ${isPrerelease ? 'bg-amber-500' : 'bg-emerald-500'}`}
            />
            <span>
              {isPrerelease ? `预览版 v${latestVersion}` : `最新版本 v${latestVersion}`} · 开源免费 · macOS / Windows / Linux
            </span>
            <ArrowRight className="size-3" />
          </Link>

          <div className="mb-4 flex items-center gap-3">
            <img
              src="/appicon.png"
              alt="折栈"
              className="size-12 rounded-2xl shadow-sm"
            />
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              折栈 · 轻量开源的本地阅读器
            </h1>
          </div>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
            安装包约 20MB，启动和翻页都很快，文章和批注全部保存在本机。订阅与阅读无需配置 AI；开启后可辅助找源、抓全文、做简报，并开放给外部 Agent 调用。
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
              阅读文档
              <ArrowRight className="size-3.5" />
            </Link>
            <a
              href="https://github.com/coolerks/Fealdhord"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-fd-border bg-fd-card px-4 py-2.5 text-sm font-medium text-fd-muted-foreground transition hover:bg-fd-muted hover:text-fd-foreground"
            >
              GitHub
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </section>

        {/* 首屏完整桌面窗口 */}
        <section className="mt-8">
          <RealAppEmbed
            eager
            embedMode="full"
            scene="today"
            todayStyle="bento"
            showSceneTabs
            height={720}
            title="折栈工作台"
          />
        </section>

        {/* 六张核心特点卡片 */}
        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-fd-border/80 bg-fd-card p-5 transition hover:border-fd-foreground/25"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary">
                    <Icon className="size-4" />
                  </div>
                  <h2 className="text-sm font-semibold">{item.title}</h2>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-fd-muted-foreground">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* 展区 1：18 套主题 + AI 生成主题 */}
        <section className="mt-20">
          <div className="mb-3 max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">18 套内置主题，也能用 AI 生成专属皮肤</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fd-muted-foreground">
              内置素笺、电子墨水、刊物、包豪斯、终端等 18 套双模式主题，浅色与深色可分别绑定不同风格，代码块高亮同步联动。如果还想更贴合个人审美，可以在软件内直接向 AI 描述你喜欢的纸感、配色与圆角，实时生成并一键应用，也支持导入导出离线主题包。
            </p>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="articles"
            initialTheme="builtin:sujian"
            showThemePicker
            clickToInteract
            height={660}
            title="18 套内置主题"
          />
        </section>

        {/* 展区 2：Today 每日阅读台 */}
        <section className="mt-20">
          <div className="mb-3 max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">Today 每日阅读台</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fd-muted-foreground">
              每天打开折栈的第一屏，将今日精选、低频宝藏源上新、稍后读、阅读进度与 AI 每日简报聚合在一起。提供工作台、报刊、杂志、聚焦 4 种排版风格，支持按需隐藏模块、回溯历史日期快照以及导出 Markdown 日报。
            </p>
          </div>
          <RealAppEmbed
            embedMode="panel"
            scene="today"
            todayStyle="editorial"
            clickToInteract
            height={620}
            title="Today 每日阅读台"
          />
        </section>

        {/* 展区 3：分类与订阅概览 */}
        <section className="mt-20">
          <div className="mb-3 max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">分类与订阅概览</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fd-muted-foreground">
              点开左侧任意分类或订阅源时，默认呈现该领域的专题概览：近期综述、核心主题标签、延伸问题、精选推荐、来源分布与你的历史批注一目了然。点击主题即可交叉筛选，也可以随时切回瀑布流或列表逐篇浏览。
            </p>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="category"
            clickToInteract
            height={680}
            title="分类与订阅概览"
          />
        </section>

        {/* 展区 4：沉浸阅读器与全文抓取 */}
        <section className="mt-20">
          <div className="mb-3 max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">沉浸阅读、全文抓取与双语批注</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fd-muted-foreground">
              遇到只输出两行摘要的残缺订阅源，点击顶栏即可自动抓取网页完整正文，也能为单个源设为默认抓取全文。右侧默认提供刻度目录方便长文跳转，内置 9 种免费与 AI 双语对照翻译引擎，划词即可在原文或译文上高亮并记录批注。
            </p>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="reader"
            clickToInteract
            height={680}
            title="沉浸阅读器"
          />
        </section>

        {/* 展区 5：AI 助手、生成式 UI 与内置工具 */}
        <section className="mt-20">
          <div className="mb-3 max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight">AI 助手、生成式 UI 与内置工具</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fd-muted-foreground">
              对话回复不再只有大段纯文本，支持在本地直接渲染五维评分卡、8 类图表、对比矩阵、时间线与交互表单，点文章卡即可进入阅读器。助手还内置多种工具：找不到好源时帮你全网搜索并一键订阅、把博客的全部历史文章批量导入本地、读写工作区文件或定时发早报到微信/飞书/钉钉/Telegram 等 9 个平台，写入与执行类操作前均需你的审批确认。
            </p>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="chat"
            clickToInteract
            height={720}
            title="AI 助手"
          />
        </section>

        {/* 底部双栏收尾：MCP 开放 + 开源与数据自由 */}
        <section className="mt-20 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-fd-border bg-fd-card p-6">
            <div>
              <h2 className="text-lg font-bold tracking-tight">开放给外部 Agent 的本地知识库</h2>
              <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">
                开启内置 MCP 服务端，按分类或单个订阅源签发访问令牌，让 Claude Desktop、Cursor 或其他外部 Agent 直接检索并引用你在折栈中收藏的文章与批注。
              </p>
            </div>
            <div className="mt-5">
              <Link
                href="/docs/extensions/mcp-server"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-fd-primary hover:underline"
              >
                查看 MCP 服务端接入指南
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-fd-border bg-fd-card p-6">
            <div>
              <h2 className="text-lg font-bold tracking-tight">完全开源，数据随时可导出</h2>
              <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">
                源码在 GitHub 完全公开，不绑账号、不锁定数据。支持通过 OPML 从其他阅读器一键迁入，也可以随时完整导出你的订阅列表与本地数据。
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/download"
                className="inline-flex items-center gap-1.5 rounded-xl bg-fd-primary px-4 py-2 text-xs font-medium text-fd-primary-foreground transition hover:opacity-90"
              >
                <Download className="size-3.5" />
                立即下载
              </Link>
              <Link
                href="/docs/getting-started/migrate"
                className="inline-flex items-center gap-1 text-xs font-medium text-fd-muted-foreground hover:text-fd-foreground"
              >
                从其他阅读器迁移 →
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* 底部 3 行 AI 头像轮播夸夸墙（全宽流式展示） */}
      <AITestimonialMarquee />
    </main>
  );
}
