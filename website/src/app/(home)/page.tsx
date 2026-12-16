import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Download,
  Globe,
  Languages,
  Palette,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import releasesData from '@/data/releases.json';

const latestVersion =
  releasesData.channels?.stable ||
  releasesData.channels?.beta ||
  releasesData.channels?.alpha ||
  '0.1.0-alpha';

const CAPABILITIES = [
  {
    icon: Shield,
    title: '本地优先 · SQLite FTS5',
    desc: '文章、全文检索索引与高亮批注全部存本地；API Key 与代理密码加密存系统钥匙串。',
  },
  {
    icon: Palette,
    title: '18 套双模式美学主题',
    desc: '完整设计令牌覆盖顶栏、侧栏、卡片与代码高亮，支持浅/深色独立绑定与离线主题包。',
  },
  {
    icon: Languages,
    title: '9 种流式双语翻译引擎',
    desc: '支持 AI 模型流式续译与 Edge、Google、Azure、阿里云等 8 种机器翻译，保留行内代码与链接。',
  },
  {
    icon: Cpu,
    title: '离线 OpenUI 与 MCP 扩展',
    desc: '内置 50+ 离线生成式 UI 组件、五维精选评估、定时 AI 会话、工具审批与工作区文件预览。',
  },
  {
    icon: Globe,
    title: '全局网络代理一体化',
    desc: '遵循系统代理或自定义 HTTP/SOCKS5，全量接管 RSS、AI、翻译、通知与远程/本地 MCP。',
  },
  {
    icon: RefreshCw,
    title: '三渠道自动更新',
    desc: '支持 Stable / Beta / Alpha 渠道切换、自定义更新源域名与 SHA-256 完整性校验。',
  },
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      {/* 顶部柔和光晕背景 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(120,119,198,0.12),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(120,119,198,0.18),transparent_65%)]"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-12 sm:px-6">
        {/* Hero */}
        <section className="flex flex-col items-center text-center">
          <Link
            href="/download"
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card/80 px-3.5 py-1 text-xs font-medium text-fd-muted-foreground backdrop-blur transition hover:border-fd-foreground/30 hover:text-fd-foreground"
          >
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>最新版本 v{latestVersion} · macOS / Windows / Linux</span>
            <ArrowRight className="size-3" />
          </Link>

          <div className="mb-4 flex items-center gap-3">
            <img
              src="/appicon.png"
              alt="折栈"
              className="size-12 rounded-2xl shadow-sm"
            />
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              折栈 · 本地优先的 AI 阅读工作台
            </h1>
          </div>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
            把每日订阅精选、沉浸双语阅读、18 套美学主题与离线生成式 UI 装进一个安静克制的跨平台桌面应用。
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/download"
              className="inline-flex items-center gap-2 rounded-xl bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground shadow-xs transition hover:opacity-90"
            >
              <Download className="size-4" />
              免费下载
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

        {/* 首屏旗舰完整 macOS 折栈窗口 */}
        <section className="mt-8">
          <RealAppEmbed
            eager
            embedMode="full"
            scene="today"
            todayStyle="bento"
            showSceneTabs
            height={720}
            title="折栈 — 完整工作台"
          />
        </section>

        {/* 6 项核心能力速览 */}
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

        {/* 展区 1：18 套真实主题切换（完整桌面窗口，支持全屏看整套软件换肤） */}
        <section className="mt-20">
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">18 套内置主题，真实界面一键换肤</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                直接注入仓库内真实的主题 CSS 设计令牌，支持完整桌面窗口实时换肤与全屏预览。
              </p>
            </div>
            <Link href="/docs/guides/themes" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
              主题文档 →
            </Link>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="articles"
            initialTheme="builtin:sujian"
            showThemePicker
            clickToInteract
            height={660}
            title="18 套内置主题实时预览"
          />
        </section>

        {/* 展区 2：Today 每日阅读台（独立组件模式，直接用软件自带顶栏切换 4 种风格） */}
        <section className="mt-20">
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Today 每日阅读台 · 工作台 / 报刊 / 杂志 / 聚焦</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                点击窗口内折栈真实顶栏即可实时切换 4 套视图风格、自定义模块与回溯历史日历。
              </p>
            </div>
            <Link href="/docs/guides/today" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
              Today 文档 →
            </Link>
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

        {/* 展区 3：分类与订阅概览（默认进入 AI 专题概览，可一键切换瀑布流文章） */}
        <section className="mt-20">
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">分类与订阅概览 · AI 专题简报</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                点击任意分类或订阅默认呈现 AI 概览：头版综述、核心主题筛选、延伸问题、发布趋势与批注聚合，可随时切换瀑布流文章列表。
              </p>
            </div>
            <Link href="/docs/guides/feeds-categories" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
              分类与概览文档 →
            </Link>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="category"
            clickToInteract
            height={680}
            title="分类与订阅概览"
          />
        </section>

        {/* 展区 4：沉浸阅读器与批注（完整窗口，默认刻度目录） */}
        <section className="mt-20">
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">沉浸阅读器、刻度目录与双语对照</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                默认右侧刻度目录快速定位章节，支持 9 种翻译引擎流式对照、W3C 双锚点划词批注与内嵌 AI 追问。
              </p>
            </div>
            <Link href="/docs/guides/reader-translate" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
              阅读器文档 →
            </Link>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="reader"
            clickToInteract
            height={680}
            title="沉浸阅读器"
          />
        </section>

        {/* 展区 5：AI 助手与离线生成式 UI（完整窗口 + 全部内置 OpenUI 组件展示） */}
        <section className="mt-20">
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">AI 助手与离线生成式 UI（OpenUI）</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                本地安全渲染全套离线生成式 UI：领域卡片、五维评分、8 类 Recharts 图表、对比矩阵、流程时间线与双向绑定交互表单。
              </p>
            </div>
            <Link href="/docs/guides/ai-assistant" className="hidden text-xs font-medium text-fd-primary hover:underline sm:inline">
              AI 助手文档 →
            </Link>
          </div>
          <RealAppEmbed
            embedMode="full"
            scene="chat"
            clickToInteract
            height={720}
            title="AI 助手与离线生成式 UI"
          />
        </section>
      </div>
    </main>
  );
}
