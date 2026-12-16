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

const isPrerelease = !releasesData.channels?.stable;
const latestVersion =
  releasesData.channels?.stable ||
  releasesData.channels?.beta ||
  releasesData.channels?.alpha ||
  '0.1.0-alpha';

const CAPABILITIES = [
  {
    icon: Shield,
    title: '数据留在本地',
    desc: '订阅、文章、全文检索与高亮批注全部保存在你的电脑里，离线也能照常阅读。',
  },
  {
    icon: Palette,
    title: '18 套风格主题',
    desc: '从宣纸素笺到电子墨水，浅色与深色可独立搭配，支持导入自定义主题。',
  },
  {
    icon: Languages,
    title: '顺手看外文',
    desc: '内置双语对照翻译，支持免费引擎与自带 AI 模型，不破坏原文排版与代码。',
  },
  {
    icon: Cpu,
    title: 'AI 按需开启',
    desc: '无需 AI 也能完整订阅和阅读；开启后可使用每日简报、高分筛选与图表问答。',
  },
  {
    icon: Globe,
    title: '内置网络代理',
    desc: '自动跟随系统代理或自定义代理地址，订阅抓取、翻译与扩展连接一步到位。',
  },
  {
    icon: RefreshCw,
    title: '三渠道更新',
    desc: '应用内检查更新，可按需切换正式、Beta 或 Alpha 渠道，下载自动校验完整性。',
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
    <main className="relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />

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
            <span
              className={`size-1.5 rounded-full ${isPrerelease ? 'bg-amber-500' : 'bg-emerald-500'}`}
            />
            <span>
              {isPrerelease ? `预览版 v${latestVersion}` : `最新版本 v${latestVersion}`} · macOS / Windows / Linux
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
              折栈 · 安静高效的桌面阅读工作台
            </h1>
          </div>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
            订阅和阅读都无需配置 AI。文章与批注全部保存在本地，需要时再开启翻译、精选筛选与 AI 助手。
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

        {/* 核心价值 */}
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

        {/* 18 套主题 */}
        <section className="mt-20">
          <h2 className="mb-2 text-2xl font-bold tracking-tight">18 套内置主题，一键换肤</h2>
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

        {/* Today 每日阅读台 */}
        <section className="mt-20">
          <h2 className="mb-2 text-2xl font-bold tracking-tight">Today 每日阅读台</h2>
          <RealAppEmbed
            embedMode="panel"
            scene="today"
            todayStyle="editorial"
            clickToInteract
            height={620}
            title="Today 每日阅读台"
          />
        </section>

        {/* 分类与订阅概览 */}
        <section className="mt-20">
          <h2 className="mb-2 text-2xl font-bold tracking-tight">分类与订阅概览</h2>
          <RealAppEmbed
            embedMode="full"
            scene="category"
            clickToInteract
            height={680}
            title="分类与订阅概览"
          />
        </section>

        {/* 沉浸阅读器 */}
        <section className="mt-20">
          <h2 className="mb-2 text-2xl font-bold tracking-tight">沉浸阅读、双语对照与划词批注</h2>
          <RealAppEmbed
            embedMode="full"
            scene="reader"
            clickToInteract
            height={680}
            title="沉浸阅读器"
          />
        </section>

        {/* AI 助手 */}
        <section className="mt-20">
          <h2 className="mb-2 text-2xl font-bold tracking-tight">AI 助手与交互式简报</h2>
          <RealAppEmbed
            embedMode="full"
            scene="chat"
            clickToInteract
            height={720}
            title="AI 助手"
          />
        </section>
      </div>
    </main>
  );
}
