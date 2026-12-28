import Link from 'next/link';
import { ArrowUpRight, ExternalLink, HardDrive, Terminal } from 'lucide-react';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import { HeroDownloadActions } from '@/components/HeroDownloadActions';
import { FeatureShowcase } from '@/components/FeatureShowcase';
import { ThemeGallery } from '@/components/ThemeGallery';
import { HomeFaq } from '@/components/HomeFaq';
import { HomeFooter } from '@/components/HomeFooter';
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

  const highlights = [
    { value: m.screen1Value, title: m.screen1Title, desc: m.screen1Desc },
    { value: m.screen2Value, title: m.screen2Title, desc: m.screen2Desc },
    { value: m.screen3Value, title: m.screen3Title, desc: m.screen3Desc },
    { value: m.screen4Value, title: m.screen4Title, desc: m.screen4Desc },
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
    <main className="fh-home relative overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />

      {/* Hero */}
      <section className="relative isolate pt-14 pb-20 sm:pt-24 sm:pb-24">
        <div
          aria-hidden="true"
          className="fh-hero-wash pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]"
        />

        <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <Link
              href={localePath(locale, '/changelog')}
              className="group mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--fh-border-strong)] bg-[var(--fh-surface)] px-3.5 py-1 text-xs font-medium text-[var(--fh-muted)] shadow-2xs transition-colors hover:border-[var(--fh-accent)] hover:text-[var(--fh-ink)]"
            >
              <span className="size-1.5 rounded-full bg-[var(--fh-accent)]" />
              <span className="font-mono text-[11px] text-[var(--fh-ink)]">
                v{latestVersion}
              </span>
              <span className="opacity-40">·</span>
              <span>{m.heroBadge}</span>
              <ArrowUpRight className="size-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <h1 className="font-editorial text-balance text-4xl font-semibold tracking-[-0.025em] text-[var(--fh-ink)] sm:text-[56px] sm:leading-[1.12]">
              {m.heroTitle}
            </h1>

            <p className="mt-5 max-w-xl text-balance text-[15px] leading-[1.8] text-[var(--fh-muted)] sm:text-[16.5px]">
              {m.heroSubtitle}
            </p>

            <div className="mt-8">
              <HeroDownloadActions align="center" locale={locale} />
            </div>

            <p className="mt-5 font-mono text-[11.5px] tracking-[0.06em] text-[var(--fh-faint)]">
              macOS · Windows · Linux · ~20 MB
            </p>
          </div>

          <div className="mt-14 sm:mt-16">
            <RealAppEmbed
              variant="showcase"
              locale={locale}
              eager
              embedMode="full"
              scene="today"
              todayStyle="bento"
              initialTheme="default"
              showSceneTabs
              height={680}
              title={m.heroEmbedTitle}
            />
          </div>

          <div className="mt-16 border-t border-[var(--fh-border)] pt-12">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((item) => (
                <div key={item.title} className="flex flex-col">
                  <span className="font-editorial text-2xl font-semibold tracking-tight tabular-nums text-[var(--fh-ink)] sm:text-[28px]">
                    {item.value}
                  </span>
                  <div className="mt-2.5 text-[14.5px] font-semibold text-[var(--fh-ink)]">
                    {item.title}
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[1.7] text-[var(--fh-muted)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <hr className="border-[var(--fh-border)]" />
      </div>

      <FeatureShowcase locale={locale} />

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <hr className="border-[var(--fh-border)]" />
      </div>

      <ThemeGallery locale={locale} />

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <hr className="border-[var(--fh-border)]" />
      </div>

      {/* Ownership & MCP */}
      <section
        id="ownership"
        className="mx-auto w-full max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28"
      >
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[var(--fh-accent)]">
            {m.ownershipEyebrow}
          </p>
          <h2 className="font-editorial mt-2.5 text-3xl font-semibold tracking-[-0.02em] text-[var(--fh-ink)] sm:text-4xl">
            {m.ownershipHeading}
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* MCP Card */}
          <div className="fh-card flex flex-col justify-between p-7 sm:p-9">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--fh-accent)]">
                <Terminal className="size-3.5" />
                <span>{m.mcpEyebrow}</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold tracking-[-0.015em] text-[var(--fh-ink)] sm:text-2xl">
                {m.mcpTitle}
              </h3>
              <p className="mt-2.5 text-sm leading-[1.75] text-[var(--fh-muted)]">
                {m.mcpDesc}
              </p>

              <div className="mt-6 overflow-hidden rounded-xl border border-[var(--fh-border)] bg-[var(--fh-subtle)]">
                <div className="flex items-center justify-between border-b border-[var(--fh-border)] px-4 py-2 text-[11px] font-medium text-[var(--fh-faint)]">
                  <span className="font-mono">mcp.json</span>
                  <span className="font-mono">read-only scope</span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-[var(--fh-ink-2)]">
                  <code>{MCP_SNIPPET}</code>
                </pre>
              </div>
            </div>

            <div className="mt-7">
              <Link
                href={localePath(locale, '/docs/extensions/mcp-server')}
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--fh-accent)] transition-opacity hover:opacity-80"
              >
                <span>{m.mcpLink}</span>
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </div>

          {/* Local-First Card */}
          <div className="fh-card flex flex-col justify-between p-7 sm:p-9">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--fh-accent)]">
                <HardDrive className="size-3.5" />
                <span>{m.localEyebrow}</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold tracking-[-0.015em] text-[var(--fh-ink)] sm:text-2xl">
                {m.localTitle}
              </h3>
              <p className="mt-2.5 text-sm leading-[1.75] text-[var(--fh-muted)]">
                {m.localDesc}
              </p>

              <dl className="mt-6 divide-y divide-[var(--fh-border)] border-y border-[var(--fh-border)]">
                {dataPrinciples.map((item) => (
                  <div key={item.key} className="flex items-baseline gap-4 py-3.5">
                    <dt className="w-16 shrink-0 text-xs font-semibold text-[var(--fh-ink)]">
                      {item.key}
                    </dt>
                    <dd className="text-[13.5px] leading-relaxed text-[var(--fh-muted)]">
                      {item.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-6">
              <Link
                href={localePath(locale, '/docs/getting-started/migrate')}
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--fh-accent)] transition-opacity hover:opacity-80"
              >
                <span>{m.localMigrateLink}</span>
                <ArrowUpRight className="size-4" />
              </Link>
              <a
                href="https://github.com/coolerks/Fealdhord"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--fh-muted)] transition-colors hover:text-[var(--fh-ink)]"
              >
                <span>{m.localGithubLink}</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <hr className="border-[var(--fh-border)]" />
      </div>

      <HomeFaq locale={locale} />

      <HomeFooter version={latestVersion} locale={locale} />
    </main>
  );
}
