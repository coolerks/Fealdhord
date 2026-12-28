import Link from 'next/link';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import { HeroDownloadActions } from '@/components/HeroDownloadActions';
import { FeatureShowcase } from '@/components/FeatureShowcase';
import { ThemeGallery } from '@/components/ThemeGallery';
import { AITestimonialMarquee } from '@/components/AITestimonialMarquee';
import { HomeFaq } from '@/components/HomeFaq';
import { HomeFooter } from '@/components/HomeFooter';
import {
  InkBrushDivider,
  InkHeroLandscape,
} from '@/components/InkWashArtwork';
import releasesData from '@/data/releases.json';
import { localePath, resolveLocale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

const latestVersion =
  releasesData.channels?.stable ||
  releasesData.channels?.beta ||
  releasesData.channels?.alpha ||
  '0.1.0-alpha';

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

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const m = getMessages(locale);

  const fourScreens = [
    { tag: m.screen1Tag, value: m.screen1Value, title: m.screen1Title, desc: m.screen1Desc },
    { tag: m.screen2Tag, value: m.screen2Value, title: m.screen2Title, desc: m.screen2Desc },
    { tag: m.screen3Tag, value: m.screen3Value, title: m.screen3Title, desc: m.screen3Desc },
    { tag: m.screen4Tag, value: m.screen4Value, title: m.screen4Title, desc: m.screen4Desc },
  ];

  const dataPrinciples = [
    { key: m.dp1Key, text: m.dp1Text },
    { key: m.dp2Key, text: m.dp2Text },
    { key: m.dp3Key, text: m.dp3Text },
    { key: m.dp4Key, text: m.dp4Text },
  ];

  const softwareJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: m.brand,
    applicationCategory: 'NewsApplication',
    operatingSystem: 'macOS, Windows, Linux',
    softwareVersion: latestVersion,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    url: `https://fealdhord.vercel.app${localePath(locale, '/')}`,
    downloadUrl: `https://fealdhord.vercel.app${localePath(locale, '/download')}`,
  };

  return (
    <main className="fh-ink ink-xuan-paper relative overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />

      <section className="relative isolate pt-14 pb-20 sm:pt-24 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[700px] overflow-hidden"
        >
          <InkHeroLandscape className="h-full w-full" />
        </div>

        <div className="relative mx-auto w-full max-w-[1200px] px-5 sm:px-8">
          <div
            aria-hidden="true"
            className="ink-vertical pointer-events-none absolute top-2 left-8 hidden items-center gap-3 font-ink text-xs tracking-[0.26em] text-[var(--ink-faint)] xl:flex"
          >
            <span>{m.heroVerticalTag}</span>
            <span className="ink-seal size-4.5 font-ink text-[9px] font-semibold">
              {m.heroSeal}
            </span>
          </div>

          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <Link
              href={localePath(locale, '/changelog')}
              className="group mb-7 inline-flex items-center gap-2 border-b border-[var(--ink-line-strong)] pb-1 text-xs tracking-[0.12em] text-[var(--ink-muted)] transition-colors hover:border-[var(--ink-seal)] hover:text-[var(--ink-charcoal)]"
            >
              <span className="font-mono text-[11px] text-[var(--ink-seal)]">v{latestVersion}</span>
              <span>·</span>
              <span className="font-ink">{m.heroBadge}</span>
              <ArrowUpRight className="size-3 opacity-60" />
            </Link>

            <h1 className="font-ink text-balance text-4xl font-semibold tracking-[0.04em] text-[var(--ink-charcoal)] sm:text-6xl sm:leading-[1.18]">
              {m.heroTitle}
            </h1>

            <p className="mt-6 max-w-xl text-balance text-[15px] leading-[1.9] text-[var(--ink-muted)] sm:text-base">
              {m.heroSubtitle}
            </p>

            <div className="mt-9">
              <HeroDownloadActions tone="ink" align="center" locale={locale} />
            </div>

            <p className="mt-6 font-mono text-[11px] tracking-[0.14em] text-[var(--ink-faint)]">
              MACOS · WINDOWS · LINUX · ~20MB
            </p>
          </div>

          <div className="mt-14 sm:mt-16">
            <RealAppEmbed
              variant="ink"
              locale={locale}
              eager
              embedMode="full"
              scene="today"
              todayStyle="bento"
              initialTheme="default"
              showSceneTabs
              height={700}
              title={m.heroEmbedTitle}
            />
          </div>

          <div className="mt-20 border-y border-[var(--ink-line)]">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4">
              {fourScreens.map((item, idx) => (
                <div
                  key={item.tag}
                  className={`flex flex-col justify-between py-9 ${
                    idx > 0 ? 'border-t border-[var(--ink-line)] sm:border-t-0' : ''
                  } ${idx % 2 === 1 ? 'sm:border-l sm:border-[var(--ink-line)] sm:pl-8' : 'sm:pr-8'} ${
                    idx >= 2 ? 'sm:border-t lg:border-t-0' : ''
                  } ${idx > 0 ? 'lg:border-l lg:border-[var(--ink-line)] lg:px-8' : 'lg:pr-8'} ${
                    idx === 3 ? 'lg:pr-0' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="font-ink text-3xl font-semibold tracking-tight tabular-nums text-[var(--ink-charcoal)]">
                      {item.value}
                    </span>
                    <span className="ink-vertical font-ink text-xs tracking-[0.22em] text-[var(--ink-indigo)]">
                      {item.tag}
                    </span>
                  </div>
                  <div className="mt-6">
                    <div className="font-ink text-[15px] font-semibold tracking-wide text-[var(--ink-charcoal)]">
                      {item.title}
                    </div>
                    <p className="mt-2 text-xs leading-[1.85] text-[var(--ink-muted)]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <InkBrushDivider className="mx-auto h-3.5 w-full max-w-lg opacity-55" />

      <FeatureShowcase locale={locale} />

      <InkBrushDivider className="mx-auto h-3.5 w-full max-w-lg opacity-55" />

      <ThemeGallery locale={locale} />

      <InkBrushDivider className="mx-auto h-3.5 w-full max-w-lg opacity-55" />

      <section
        id="ownership"
        className="mx-auto w-full max-w-[1200px] px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mb-12">
          <div className="flex items-center gap-2.5 text-xs tracking-[0.16em] text-[var(--ink-faint)]">
            <span className="ink-seal size-5 font-ink text-[11px] font-semibold">
              {m.ownershipSeal}
            </span>
            <span className="font-ink">{m.ownershipEyebrow}</span>
          </div>
          <h2 className="font-ink mt-3 text-3xl font-semibold tracking-[0.04em] text-[var(--ink-charcoal)] sm:text-4xl">
            {m.ownershipHeading}
          </h2>
        </div>

        <div className="border-y border-[var(--ink-line-strong)] bg-[var(--ink-surface)]/75">
          <div className="grid lg:grid-cols-[1fr_28px_1fr]">
            <div className="flex flex-col justify-between p-7 sm:p-10">
              <div>
                <p className="font-ink text-xs tracking-[0.18em] text-[var(--ink-indigo)]">
                  {m.mcpEyebrow}
                </p>
                <h3 className="font-ink mt-3 text-2xl font-semibold tracking-wide text-[var(--ink-charcoal)]">
                  {m.mcpTitle}
                </h3>
                <p className="mt-3 text-sm leading-[1.85] text-[var(--ink-muted)]">
                  {m.mcpDesc}
                </p>

                <pre className="mt-6 overflow-x-auto border-y border-[var(--ink-line)] bg-[var(--ink-bg)]/70 p-4 font-mono text-[12px] leading-relaxed text-[var(--ink-heavy)]">
                  <code>{MCP_SNIPPET}</code>
                </pre>
              </div>

              <div className="mt-8">
                <Link
                  href={localePath(locale, '/docs/extensions/mcp-server')}
                  className="inline-flex items-center gap-1.5 border-b border-[var(--ink-indigo)] pb-0.5 font-ink text-sm tracking-wider text-[var(--ink-indigo)] transition-opacity hover:opacity-75"
                >
                  <span>{m.mcpLink}</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden flex-col items-center justify-between border-x border-[var(--ink-line)] py-8 lg:flex"
            >
              <span className="h-3 w-3 rotate-45 border-t border-l border-[var(--ink-line-strong)]" />
              <span className="ink-vertical font-ink text-[10px] tracking-[0.3em] text-[var(--ink-faint)]">
                {m.ownershipSpine}
              </span>
              <span className="h-3 w-3 rotate-45 border-r border-b border-[var(--ink-line-strong)]" />
            </div>

            <div className="flex flex-col justify-between border-t border-[var(--ink-line)] p-7 sm:p-10 lg:border-t-0">
              <div>
                <p className="font-ink text-xs tracking-[0.18em] text-[var(--ink-jade)]">
                  {m.localEyebrow}
                </p>
                <h3 className="font-ink mt-3 text-2xl font-semibold tracking-wide text-[var(--ink-charcoal)]">
                  {m.localTitle}
                </h3>
                <p className="mt-3 text-sm leading-[1.85] text-[var(--ink-muted)]">
                  {m.localDesc}
                </p>

                <dl className="mt-7 divide-y divide-[var(--ink-line)] border-y border-[var(--ink-line)]">
                  {dataPrinciples.map((item) => (
                    <div key={item.key} className="flex items-baseline gap-4 py-3.5">
                      <dt className="shrink-0 font-ink text-xs font-semibold tracking-[0.14em] text-[var(--ink-seal)]">
                        {item.key}
                      </dt>
                      <dd className="text-sm leading-relaxed text-[var(--ink-heavy)]">
                        {item.text}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <Link
                  href={localePath(locale, '/docs/getting-started/migrate')}
                  className="inline-flex items-center gap-1.5 border-b border-[var(--ink-indigo)] pb-0.5 font-ink text-sm tracking-wider text-[var(--ink-indigo)] transition-opacity hover:opacity-75"
                >
                  <span>{m.localMigrateLink}</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
                <a
                  href="https://github.com/coolerks/Fealdhord"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-charcoal)]"
                >
                  <span>{m.localGithubLink}</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <InkBrushDivider className="mx-auto h-3.5 w-full max-w-lg opacity-55" />

      <AITestimonialMarquee locale={locale} />

      <InkBrushDivider className="mx-auto h-3.5 w-full max-w-lg opacity-55" />

      <HomeFaq locale={locale} />

      <HomeFooter version={latestVersion} locale={locale} />
    </main>
  );
}
