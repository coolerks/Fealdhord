import Link from 'next/link';
import { ArrowUpRight, Check, ExternalLink } from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import { HeroDownloadActions } from '@/components/HeroDownloadActions';
import { FeatureShowcase } from '@/components/FeatureShowcase';
import { ThemeGallery } from '@/components/ThemeGallery';
import { AITestimonialMarquee } from '@/components/AITestimonialMarquee';
import { HomeFaq } from '@/components/HomeFaq';
import { HomeFooter } from '@/components/HomeFooter';
import {
  RisoCornerBird,
  RisoHeroLeft,
  RisoHeroRight,
  RisoMcpArt,
  RisoOwnershipArt,
  RisoSpecBilingual,
  RisoSpecLocal,
  RisoSpecSpeed,
  RisoSpecTheme,
} from '@/components/RisoIllustrations';
import releasesData from '@/data/releases.json';

const isPrerelease = !releasesData.channels?.stable;
const latestVersion =
  releasesData.channels?.stable ||
  releasesData.channels?.beta ||
  releasesData.channels?.alpha ||
  '0.1.0-alpha';

const SPECS = [
  {
    badge: 'LIGHTWEIGHT',
    Art: RisoSpecSpeed,
    value: '~20 MB',
    title: '原生轻量，启动飞快',
    desc: 'Go 与原生 WebView 构建，翻页与检索跟手，没有沉重的内存负担。',
  },
  {
    badge: 'LOCAL-FIRST',
    Art: RisoSpecLocal,
    value: '0 账号',
    title: '数据全留在本机',
    desc: '不强制登录，文章、批注与凭据只存硬盘，支持端到端加密备份与 S3。',
  },
  {
    badge: 'THEMES',
    Art: RisoSpecTheme,
    value: '18 套',
    title: '双模式美学皮肤',
    desc: '浅深色可分别搭配，也能在软件内直接让 AI 现场生成你的专属主题。',
  },
  {
    badge: 'BILINGUAL',
    Art: RisoSpecBilingual,
    value: '9 引擎',
    title: '抓全文与双语对照',
    desc: '残缺摘要源一键抓完整正文，原文与译文均可划词高亮记批注。',
  },
];

const MCP_SNIPPET = `{
  "mcpServers": {
    "fealdhord": {
      "url": "http://127.0.0.1:43210/mcp",
      "headers": {
        "Authorization": "Bearer fh_scope_tech_read"
      }
    }
  }
}`;

const DATA_PRINCIPLES = [
  '完整开源免费，无会员订阅墙、无遥测追踪',
  'OPML 一键迁入与导出，不锁定你的订阅列表',
  '文章、高亮与设置支持 .fhbak 端到端加密备份',
  '兼容自定义 S3 存储桶，跨设备换机自主掌控',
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
    <main className="fh-riso relative overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />

      {/* 首屏杂志封面区：两侧定制孔版印刷插画 + 中央封面排版 + 画册展框窗口 */}
      <section className="relative isolate pt-14 pb-20 sm:pt-18 sm:pb-24">
        <div
          aria-hidden="true"
          className="riso-halftone-bg pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] [mask-image:linear-gradient(180deg,black_0%,transparent_100%)]"
        />

        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* 左侧定制插画：翻开的书页化作丘陵 + 衔着信笺的折纸鸟 */}
            <div className="hidden lg:col-span-3 lg:flex lg:justify-start">
              <RisoHeroLeft className="h-[195px] w-[235px]" />
            </div>

            {/* 中央独立杂志封面主文案 */}
            <div className="flex flex-col items-center text-center lg:col-span-6">
              <Link
                href="/changelog"
                className="riso-card group mb-6 inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-xs font-medium text-[var(--riso-muted)] transition hover:border-[var(--riso-ink)] hover:text-[var(--riso-ink)]"
              >
                <span className="rounded-full bg-[var(--riso-blue)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {isPrerelease ? `v${latestVersion}` : `v${latestVersion}`}
                </span>
                <span>开源免费 · 看看更新了什么</span>
                <ArrowUpRight className="size-3.5 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>

              <h1 className="text-balance text-4xl font-extrabold tracking-[-0.04em] text-[var(--riso-ink)] sm:text-6xl sm:leading-[1.1]">
                静下来，
                <br />
                把好内容<span className="riso-highlight">读透</span>。
              </h1>

              <p className="mt-5 max-w-xl text-balance text-[15px] leading-relaxed text-[var(--riso-muted)] sm:text-base">
                安静、轻快的本地优先桌面阅读工作台。无需配置 AI 即可顺手订阅与精读；开启后可辅助找源、抓全文、做简报，并开放给外部 Agent 调用。
              </p>

              <div className="mt-8">
                <HeroDownloadActions tone="riso" />
              </div>

              <p className="mt-5 font-mono text-[11px] tracking-[0.06em] text-[var(--riso-faint)]">
                MACOS · WINDOWS · LINUX · ~20MB · NO ACCOUNT REQUIRED
              </p>
            </div>

            {/* 右侧定制插画：阅读台灯 + 书栈 + 热咖啡杯 */}
            <div className="hidden lg:col-span-3 lg:flex lg:justify-end">
              <RisoHeroRight className="h-[195px] w-[235px]" />
            </div>
          </div>

          {/* 真实桌面工作台（左上角停驻一只折纸小鸟） */}
          <div className="relative mt-12 sm:mt-14">
            <RisoCornerBird className="pointer-events-none absolute -top-11 left-6 z-10 hidden h-[56px] w-[82px] sm:block" />
            <RealAppEmbed
              variant="riso"
              eager
              embedMode="full"
              scene="today"
              todayStyle="bento"
              showSceneTabs
              height={700}
              title="折栈工作台"
            />
          </div>

          {/* 四格孔版三套色核心特质卡（每卡配专属迷你插画） */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPECS.map((item) => {
              const ArtComp = item.Art;
              return (
                <div
                  key={item.badge}
                  className="riso-card flex flex-col justify-between rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--riso-faint)] uppercase">
                      {item.badge}
                    </span>
                    <ArtComp className="h-[44px] w-[58px] shrink-0" />
                  </div>
                  <div className="mt-2">
                    <div className="text-3xl font-extrabold tracking-[-0.035em] tabular-nums text-[var(--riso-ink)]">
                      {item.value}
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-[var(--riso-ink)]">
                      {item.title}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--riso-muted)]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 01 · 左右非对称联动工作流（含 4 幅专属叙事插画） */}
      <FeatureShowcase />

      {/* 02 · 18 套主题色票画廊（含色卡扇插画） */}
      <ThemeGallery />

      {/* 03 · 开放 MCP 与数据主权 */}
      <section className="mx-auto w-full max-w-[1240px] border-t border-[var(--riso-line)] px-5 py-24 sm:px-8 sm:py-28">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--riso-blue)] uppercase">
            <span className="size-2 rounded-full bg-[var(--riso-blue)] ring-1 ring-[var(--riso-ink)]" />
            <span>03 · OPENNESS &amp; OWNERSHIP</span>
          </div>
          <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-[-0.035em] text-[var(--riso-ink)] sm:text-5xl sm:leading-[1.12]">
            你的阅读资产，只属于你。
          </h2>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* 左卡：内置 MCP 服务端 + 插画 + 配置示例 */}
          <div className="riso-card flex flex-col justify-between rounded-[22px] p-7 sm:p-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="rounded border border-[var(--riso-ink)] bg-[var(--riso-blue-soft)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--riso-blue)] uppercase">
                    MCP SERVER
                  </span>
                  <h3 className="mt-3 text-2xl font-bold tracking-[-0.025em] text-[var(--riso-ink)]">
                    开放给外部 Agent 的本地知识库
                  </h3>
                </div>
                <RisoMcpArt className="hidden h-[72px] w-[110px] shrink-0 sm:block" />
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--riso-muted)]">
                开启内置 MCP 服务并按分类或订阅源签发只读令牌，让 Claude Desktop、Cursor 或其他 Agent 直接检索你收藏的文章与批注。
              </p>

              <pre className="mt-6 overflow-x-auto rounded-xl border-[1.25px] border-[var(--riso-line-strong)] bg-[var(--riso-paper)] p-4 font-mono text-[12px] leading-relaxed text-[var(--riso-ink)]">
                <code>{MCP_SNIPPET}</code>
              </pre>
            </div>

            <div className="mt-6 border-t border-[var(--riso-line)] pt-5">
              <Link
                href="/docs/extensions/mcp-server"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--riso-blue)] transition hover:opacity-80"
              >
                <span>查看 MCP 服务端接入指南</span>
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </div>

          {/* 右卡：开源与数据主权 */}
          <div className="riso-card flex flex-col justify-between rounded-[22px] p-7 sm:p-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="rounded border border-[var(--riso-ink)] bg-[var(--riso-green-soft)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--riso-green)] uppercase">
                    OPEN SOURCE · LOCAL-FIRST
                  </span>
                  <h3 className="mt-3 text-2xl font-bold tracking-[-0.025em] text-[var(--riso-ink)]">
                    零云端围墙，随时迁入迁出
                  </h3>
                </div>
                <RisoOwnershipArt className="hidden h-[72px] w-[110px] shrink-0 sm:block" />
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--riso-muted)]">
                不绑定账号，不把你的阅读历史锁在私有服务器里。代码在 GitHub 完全公开，随时可迁移、可备份、可审计。
              </p>

              <ul className="mt-7 divide-y divide-[var(--riso-line)] border-y border-[var(--riso-line)]">
                {DATA_PRINCIPLES.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 py-3.5 text-sm font-medium text-[var(--riso-ink)]/90"
                  >
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md border border-[var(--riso-ink)] bg-[var(--riso-yellow)] text-[#131722]">
                      <Check className="size-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-[var(--riso-line)] pt-5">
              <Link
                href="/docs/getting-started/migrate"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--riso-blue)] transition hover:opacity-80"
              >
                <span>从其他阅读器迁移</span>
                <ArrowUpRight className="size-4" />
              </Link>
              <a
                href="https://github.com/coolerks/Fealdhord"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--riso-muted)] transition hover:text-[var(--riso-ink)]"
              >
                <span>浏览 GitHub 源码</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 04 · 保留底部 3 行 AI 夸夸墙 */}
      <AITestimonialMarquee />

      {/* 05 · 左右两栏常见问题 */}
      <HomeFaq />

      {/* 深夜印厂墨蓝夜读收尾 CTA + 页脚 */}
      <HomeFooter version={latestVersion} />
    </main>
  );
}
