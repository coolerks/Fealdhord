'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { track } from '@vercel/analytics';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Server,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { formatMessage, getMessages, type WebsiteMessages } from '@/i18n';

export type Channel = 'stable' | 'beta' | 'alpha';
export type PlatformKey = 'darwin' | 'windows' | 'linux';

export interface ReleaseAsset {
  name: string;
  platform: PlatformKey;
  arch: string;
  format: string;
  install_kind: string;
  url: string;
  size: number;
  sha256: string;
}

export interface ReleaseEntry {
  version: string;
  tag: string;
  name: string;
  release_channel: Channel;
  published_at: string;
  release_url: string;
  notes: string;
  assets: ReleaseAsset[];
}

export interface ReleasesPayload {
  repo: string;
  generated_at: string;
  channels: Record<Channel, string | null>;
  releases: ReleaseEntry[];
}

const PLATFORM_META: Record<
  PlatformKey,
  {
    label: string;
    recommendedFormat: string;
    recommendedExt: string;
    installAnchor: string;
  }
> = {
  darwin: {
    label: 'macOS',
    recommendedFormat: 'dmg',
    recommendedExt: '.dmg',
    installAnchor: '/docs/getting-started/install#macos',
  },
  windows: {
    label: 'Windows',
    recommendedFormat: 'setup_exe',
    recommendedExt: 'Setup.exe',
    installAnchor: '/docs/getting-started/install#windows',
  },
  linux: {
    label: 'Linux',
    recommendedFormat: 'appimage',
    recommendedExt: '.AppImage',
    installAnchor: '/docs/getting-started/install#linux',
  },
};

const FORMAT_SHORT_EXT: Record<string, string> = {
  setup_exe: 'Setup.exe',
  msi: '.msi',
  portable_exe: '.exe',
  portable_zip: '.zip',
  dmg: '.dmg',
  pkg: '.pkg',
  app_zip: '.app.zip',
  appimage: '.AppImage',
  deb: '.deb',
  rpm: '.rpm',
  pkg_tar_zst: '.pkg.tar.zst',
  tar_gz: '.tar.gz',
};

function getFormatInfo(m: WebsiteMessages, format: string): { label: string; when: string } {
  const dict = m as Record<string, string>;
  return {
    label: dict[`fmt_${format}_label`] ?? format,
    when: dict[`fmt_${format}_when`] ?? m.dlStandardPkg,
  };
}

function getArchTitle(m: WebsiteMessages, arch: string): string {
  const dict = m as Record<string, string>;
  return dict[`arch_${arch}_title`] ?? arch;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function detectEnvironment(): { platform: PlatformKey; isMobile: boolean; prefersArm64: boolean } {
  if (typeof navigator === 'undefined') {
    return { platform: 'darwin', isMobile: false, prefersArm64: true };
  }
  const ua = navigator.userAgent.toLowerCase();
  const isMobile = /iphone|ipad|ipod|android|mobile/.test(ua);
  let platform: PlatformKey = 'darwin';
  if (ua.includes('win')) platform = 'windows';
  else if (ua.includes('linux') && !ua.includes('android')) platform = 'linux';
  else platform = 'darwin';

  const prefersArm64 =
    platform === 'darwin' || ua.includes('arm64') || ua.includes('aarch64');
  return { platform, isMobile, prefersArm64 };
}

function pickRecommendedAsset(
  assets: ReleaseAsset[],
  platform: PlatformKey,
  prefersArm64: boolean,
): ReleaseAsset | null {
  const fmt = PLATFORM_META[platform].recommendedFormat;
  const preferred = assets.filter((a) => a.format === fmt);
  const pool = preferred.length > 0 ? preferred : assets;
  if (pool.length === 0) return null;
  if (platform === 'darwin') {
    return (
      pool.find((a) => a.arch === (prefersArm64 ? 'arm64' : 'amd64')) ??
      pool.find((a) => a.arch === 'universal') ??
      pool[0]
    );
  }
  return pool.find((a) => a.arch === 'amd64') ?? pool[0];
}

export function DownloadCenter({
  data,
  locale = i18n.defaultLanguage,
}: {
  data: ReleasesPayload;
  locale?: Locale;
}) {
  const m = getMessages(locale);

  const channelLabel: Record<Channel, string> = {
    stable: m.dlChannelStable,
    beta: m.dlChannelBeta,
    alpha: m.dlChannelAlpha,
  };

  const availableChannels = useMemo(
    () => (['stable', 'beta', 'alpha'] as Channel[]).filter((ch) => Boolean(data.channels[ch])),
    [data.channels],
  );
  const defaultChannel: Channel = availableChannels[0] ?? 'alpha';

  const [channel, setChannel] = useState<Channel>(defaultChannel);
  const [platform, setPlatform] = useState<PlatformKey>('darwin');
  const [isMobile, setIsMobile] = useState(false);
  const [prefersArm64, setPrefersArm64] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [linuxFormat, setLinuxFormat] = useState<string>('appimage');
  const [copiedKey, setCopiedKey] = useState<string>('');

  useEffect(() => {
    const env = detectEnvironment();
    setPlatform(env.platform);
    setIsMobile(env.isMobile);
    setPrefersArm64(env.prefersArm64);
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const currentRelease = useMemo(() => {
    const allowed =
      channel === 'stable'
        ? new Set<Channel>(['stable'])
        : channel === 'beta'
          ? new Set<Channel>(['stable', 'beta'])
          : new Set<Channel>(['stable', 'beta', 'alpha']);
    return data.releases.find((r) => allowed.has(r.release_channel)) ?? null;
  }, [channel, data.releases]);

  const platformAssets = useMemo(() => {
    if (!currentRelease) return [];
    return currentRelease.assets.filter((a) => a.platform === platform);
  }, [currentRelease, platform]);

  const recommendedAsset = useMemo(
    () => pickRecommendedAsset(platformAssets, platform, prefersArm64),
    [platformAssets, platform, prefersArm64],
  );

  const otherAssets = useMemo(() => {
    if (!recommendedAsset) return platformAssets;
    return platformAssets.filter((a) => a.name !== recommendedAsset.name);
  }, [platformAssets, recommendedAsset]);

  const modalAssets = useMemo(() => {
    const base =
      platform === 'linux'
        ? (() => {
            const byFmt = platformAssets.filter((a) => a.format === linuxFormat);
            return byFmt.length > 0 ? byFmt : platformAssets;
          })()
        : (() => {
            const recFmt = PLATFORM_META[platform].recommendedFormat;
            const matched = platformAssets.filter((a) => a.format === recFmt);
            return matched.length > 0 ? matched : platformAssets;
          })();

    const order: Record<string, number> =
      platform === 'darwin'
        ? { arm64: 0, universal: 1, amd64: 2 }
        : { amd64: 0, arm64: 1, '386': 2 };

    return [...base].sort((a, b) => (order[a.arch] ?? 9) - (order[b.arch] ?? 9));
  }, [platformAssets, platform, linuxFormat]);

  const linuxFormatsAvailable = useMemo(() => {
    const order = ['appimage', 'deb', 'rpm', 'pkg_tar_zst', 'tar_gz'];
    const present = new Set(platformAssets.map((a) => a.format));
    return order.filter((f) => present.has(f));
  }, [platformAssets]);

  const copyText = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadClick = (asset: ReleaseAsset) => {
    try {
      track('download_click', {
        platform: asset.platform,
        arch: asset.arch,
        format: asset.format,
        version: currentRelease?.version ?? '',
        channel: currentRelease?.release_channel ?? channel,
      });
    } catch {
      // ignore
    }
  };

  const isPrereleaseOnly = !data.channels.stable;
  const meta = PLATFORM_META[platform];
  const installHref = localePath(locale, meta.installAnchor);

  return (
    <div className="space-y-8">
      {isMobile && (
        <div className="flex flex-col gap-3 rounded-2xl border border-fd-border bg-fd-muted/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 size-5 shrink-0 text-fd-primary" />
            <div>
              <p className="text-sm font-semibold">{m.dlMobileTitle}</p>
              <p className="mt-0.5 text-xs text-fd-muted-foreground">{m.dlMobileDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const url =
                typeof window !== 'undefined'
                  ? window.location.href
                  : `https://fealdhord.vercel.app${localePath(locale, '/download')}`;
              void copyText('page-url', url);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-fd-primary px-4 py-2 text-xs font-medium text-fd-primary-foreground"
          >
            {copiedKey === 'page-url' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copiedKey === 'page-url' ? m.dlCopiedLink : m.dlCopyLink}
          </button>
        </div>
      )}

      {currentRelease && currentRelease.release_channel !== 'stable' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              {formatMessage(m.dlPrereleaseHeading, {
                channel: channelLabel[currentRelease.release_channel],
                version: currentRelease.version,
              })}
            </p>
            <p className="text-xs leading-relaxed text-fd-muted-foreground">
              {isPrereleaseOnly ? m.dlPrereleaseOnlyDesc : m.dlPrereleaseSwitchDesc}
            </p>
          </div>
        </div>
      )}

      {availableChannels.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-fd-muted-foreground">{m.dlChannelLabel}</span>
          {availableChannels.map((ch) => {
            const active = channel === ch;
            return (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-fd-primary bg-fd-primary text-fd-primary-foreground'
                    : 'border-fd-border bg-fd-card text-fd-muted-foreground hover:text-fd-foreground'
                }`}
              >
                <span>{channelLabel[ch]}</span>
                <span className="font-mono opacity-80">v{data.channels[ch]}</span>
              </button>
            );
          })}
        </div>
      )}

      <section className="rounded-2xl border border-fd-border bg-fd-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-fd-border/70 pb-5">
          <div className="inline-flex items-center gap-1 rounded-xl border border-fd-border bg-fd-muted/40 p-1">
            {(['darwin', 'windows', 'linux'] as PlatformKey[]).map((p) => {
              const active = platform === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-fd-background text-fd-foreground'
                      : 'text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  <Laptop className="size-3.5" />
                  {PLATFORM_META[p].label}
                </button>
              );
            })}
          </div>

          {currentRelease && (
            <div className="flex items-center gap-3 text-xs text-fd-muted-foreground">
              <span>
                {formatMessage(m.dlPublishedAt, {
                  date: new Date(currentRelease.published_at).toLocaleDateString(locale),
                })}
              </span>
              <Link
                href={localePath(locale, '/changelog')}
                className="font-medium text-fd-primary hover:underline"
              >
                {m.dlViewChangelog}
              </Link>
            </div>
          )}
        </div>

        {currentRelease && recommendedAsset ? (
          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-fd-primary/10 px-2.5 py-0.5 text-xs font-medium text-fd-primary">
                  {formatMessage(m.dlRecommendedBadge, { platform: meta.label })}
                </span>
                <span className="font-mono text-xs text-fd-muted-foreground">
                  v{currentRelease.version}
                </span>
                {currentRelease.release_channel !== 'stable' && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    {channelLabel[currentRelease.release_channel]}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {formatMessage(m.dlRecommendedHeading, {
                  platform: meta.label,
                  ext: FORMAT_SHORT_EXT[recommendedAsset.format] ?? meta.recommendedExt,
                })}
              </h2>

              <p className="max-w-xl text-sm text-fd-muted-foreground">
                {getFormatInfo(m, recommendedAsset.format).when || m.dlDefaultWhen}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-fd-muted-foreground">
                <span>
                  {m.dlVersionLabel}{' '}
                  <strong className="font-mono text-fd-foreground">v{currentRelease.version}</strong>
                </span>
                <span>
                  {m.dlSizeLabel}{' '}
                  <strong className="text-fd-foreground">{formatBytes(recommendedAsset.size)}</strong>
                </span>
                {recommendedAsset.sha256 && (
                  <button
                    type="button"
                    onClick={() => void copyText('rec-sha', recommendedAsset.sha256)}
                    className="inline-flex items-center gap-1 font-mono hover:text-fd-foreground"
                    title={recommendedAsset.sha256}
                  >
                    <span>SHA-256: {recommendedAsset.sha256.slice(0, 12)}…</span>
                    {copiedKey === 'rec-sha' ? (
                      <Check className="size-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-fd-primary px-6 py-3.5 text-sm font-semibold text-fd-primary-foreground transition-opacity hover:opacity-90"
              >
                <Download className="size-4" />
                <span>
                  {formatMessage(
                    currentRelease.release_channel === 'stable' ? m.dlBtnStable : m.dlBtnPreview,
                    { ext: FORMAT_SHORT_EXT[recommendedAsset.format] ?? meta.recommendedExt },
                  )}
                </span>
              </button>
              <a
                href={currentRelease.release_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-fd-border px-4 py-2 text-xs font-medium text-fd-muted-foreground transition hover:bg-fd-muted hover:text-fd-foreground"
              >
                GitHub Releases
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-fd-muted-foreground">
            {m.dlNoAssetBefore}
            <a
              href={`https://github.com/${data.repo}/releases`}
              target="_blank"
              rel="noreferrer"
              className="text-fd-primary underline"
            >
              GitHub Releases
            </a>
            {m.dlNoAssetAfter}
          </div>
        )}

        <div className="mt-6 rounded-xl border border-fd-border/80 bg-fd-muted/35 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-fd-foreground">
              <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{formatMessage(m.dlGuideTitle, { platform: meta.label })}</span>
            </div>
            <Link href={installHref} className="font-medium text-fd-primary hover:underline">
              {m.dlGuideFullLink}
            </Link>
          </div>

          {platform === 'darwin' && (
            <div className="mt-3 space-y-2 text-fd-muted-foreground">
              <p>{m.dlMacIntro}</p>
              <ol className="list-decimal space-y-1 pl-4">
                <li>{m.dlMacStep1}</li>
                <li>{m.dlMacStep2}</li>
              </ol>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-fd-border bg-fd-background px-3 py-2 font-mono text-[11px] text-fd-foreground">
                <code className="overflow-x-auto">xattr -cr /Applications/折栈.app</code>
                <button
                  type="button"
                  onClick={() => void copyText('mac-xattr', 'xattr -cr /Applications/折栈.app')}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
                >
                  {copiedKey === 'mac-xattr' ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  <span>{copiedKey === 'mac-xattr' ? m.dlCopied : m.dlCopy}</span>
                </button>
              </div>
            </div>
          )}

          {platform === 'windows' && (
            <div className="mt-3 space-y-2 text-fd-muted-foreground">
              <p>{m.dlWinIntro}</p>
              <ol className="list-decimal space-y-1 pl-4">
                <li>{m.dlWinStep1}</li>
                <li>{m.dlWinStep2}</li>
              </ol>
            </div>
          )}

          {platform === 'linux' && (
            <div className="mt-3 space-y-2 text-fd-muted-foreground">
              <p>{m.dlLinuxIntro}</p>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-fd-border bg-fd-background px-3 py-2 font-mono text-[11px] text-fd-foreground">
                <code className="overflow-x-auto">
                  chmod +x Fealdhord-*-linux-*.AppImage &amp;&amp; ./Fealdhord-*-linux-*.AppImage
                </code>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      'linux-run',
                      'chmod +x Fealdhord-*-linux-*.AppImage && ./Fealdhord-*-linux-*.AppImage',
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
                >
                  {copiedKey === 'linux-run' ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  <span>{copiedKey === 'linux-run' ? m.dlCopied : m.dlCopy}</span>
                </button>
              </div>
              <p className="text-[11px]">
                Ubuntu/Debian: <code className="rounded bg-fd-background px-1">sudo apt install libwebkit2gtk-4.1-0</code> ·{' '}
                Fedora: <code className="rounded bg-fd-background px-1">sudo dnf install webkit2gtk4.1</code> ·{' '}
                Arch: <code className="rounded bg-fd-background px-1">sudo pacman -S webkit2gtk-4.1</code>
              </p>
            </div>
          )}
        </div>
      </section>

      {otherAssets.length > 0 && (
        <details className="group rounded-2xl border border-fd-border bg-fd-card">
          <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-sm font-medium select-none">
            <span>
              {formatMessage(m.dlOtherFormats, {
                platform: meta.label,
                count: otherAssets.length,
              })}
            </span>
            <ChevronDown className="size-4 text-fd-muted-foreground transition group-open:rotate-180" />
          </summary>
          <div className="divide-y divide-fd-border/70 border-t border-fd-border/70 px-6 pb-2">
            {otherAssets.map((asset) => {
              const info = getFormatInfo(m, asset.format);
              return (
                <div
                  key={asset.name}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{info.label}</span>
                      <span className="rounded bg-fd-muted px-1.5 py-0.5 font-mono text-[11px] uppercase">
                        {asset.arch}
                      </span>
                      <span className="text-xs text-fd-muted-foreground">
                        {formatBytes(asset.size)}
                      </span>
                    </div>
                    <p className="text-xs text-fd-muted-foreground">{info.when}</p>
                    {asset.sha256 && (
                      <button
                        type="button"
                        onClick={() => void copyText(asset.name, asset.sha256)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-fd-muted-foreground hover:text-fd-foreground"
                        title={asset.sha256}
                      >
                        SHA-256: {asset.sha256.slice(0, 14)}…
                        {copiedKey === asset.name ? (
                          <Check className="size-3 text-emerald-500" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    )}
                  </div>
                  <a
                    href={asset.url}
                    onClick={() => handleDownloadClick(asset)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-fd-border px-3.5 py-2 text-xs font-medium transition hover:bg-fd-muted"
                  >
                    <Download className="size-3.5" />
                    {m.dlDownload}
                  </a>
                </div>
              );
            })}
          </div>
        </details>
      )}

      <section className="rounded-2xl border border-fd-border bg-fd-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-fd-primary/10 px-2.5 py-0.5 text-xs font-medium text-fd-primary">
              <Server className="size-3.5" />
              <span>{m.dlSelfHostBadge}</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">
              {m.dlSelfHostTitle}
            </h2>
            <p className="text-sm leading-relaxed text-fd-muted-foreground">
              {m.dlSelfHostDesc}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium">
              <Link
                href={localePath(locale, '/docs/getting-started/self-hosted')}
                className="inline-flex items-center gap-1 text-fd-primary hover:underline"
              >
                <span>{m.dlSelfHostGuide}</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
              <a
                href="https://github.com/coolerks/Fealdhord/releases"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-fd-muted-foreground hover:text-fd-foreground"
              >
                <span>{m.dlSelfHostReleases}</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>

          <div className="w-full max-w-md space-y-2 rounded-xl border border-fd-border bg-fd-muted/40 p-4 font-mono text-[11.5px]">
            <div className="flex items-center justify-between gap-2 text-fd-muted-foreground">
              <span>Docker Compose</span>
              <button
                type="button"
                onClick={() => void copyText('docker-compose-up', 'docker compose up -d')}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-fd-muted hover:text-fd-foreground"
              >
                {copiedKey === 'docker-compose-up' ? (
                  <Check className="size-3 text-emerald-500" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copiedKey === 'docker-compose-up' ? m.dlCopied : m.dlCopy}</span>
              </button>
            </div>
            <pre className="overflow-x-auto text-fd-foreground">
              <code>{`docker compose up -d\n# http://127.0.0.1:8080`}</code>
            </pre>
          </div>
        </div>
      </section>

      {modalOpen && currentRelease && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-picker-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-fd-border bg-fd-background p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="download-picker-title" className="text-base font-bold">
                  {formatMessage(m.dlModalTitle, { platform: meta.label })}
                </h3>
                <p className="mt-1 text-xs text-fd-muted-foreground">
                  {formatMessage(m.dlModalSubtitle, {
                    version: currentRelease.version,
                    channel: channelLabel[currentRelease.release_channel],
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
                aria-label={m.dlModalClose}
              >
                <X className="size-4" />
              </button>
            </div>

            {platform === 'linux' && linuxFormatsAvailable.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-fd-muted-foreground">
                  {m.dlModalLinuxFormat}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {linuxFormatsAvailable.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setLinuxFormat(fmt)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        linuxFormat === fmt
                          ? 'border-fd-primary bg-fd-primary/10 text-fd-primary'
                          : 'border-fd-border text-fd-muted-foreground hover:text-fd-foreground'
                      }`}
                    >
                      {fmt === 'appimage'
                        ? m.dlLinuxAppImageRec
                        : fmt === 'deb'
                          ? 'Ubuntu / Debian (.deb)'
                          : fmt === 'rpm'
                            ? 'Fedora / RHEL (.rpm)'
                            : fmt === 'pkg_tar_zst'
                              ? 'Arch (.pkg.tar.zst)'
                              : m.dlLinuxGeneric}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {modalAssets.map((asset) => {
                const title =
                  platform === 'darwin' && asset.arch === 'arm64'
                    ? 'Apple Silicon'
                    : platform === 'darwin' && asset.arch === 'amd64'
                      ? m.dlMacIntel
                      : getArchTitle(m, asset.arch);
                const isRec =
                  (platform === 'darwin' && asset.arch === 'arm64') ||
                  (platform !== 'darwin' && asset.arch === 'amd64');
                return (
                  <a
                    key={asset.name}
                    href={asset.url}
                    onClick={() => {
                      handleDownloadClick(asset);
                      setModalOpen(false);
                    }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-fd-border bg-fd-card p-3.5 transition hover:border-fd-primary"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{title}</span>
                        {isRec && (
                          <span className="rounded bg-fd-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-fd-primary">
                            {m.dlArchRecommended}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-fd-muted-foreground">
                        {asset.name} · {formatBytes(asset.size)}
                      </p>
                    </div>
                    <Download className="size-4 shrink-0 text-fd-primary" />
                  </a>
                );
              })}
            </div>

            {platform === 'windows' && (
              <p className="mt-3 text-[11px] text-fd-muted-foreground">{m.dlWin64Note}</p>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-fd-border/70 pt-3 text-xs">
              <Link
                href={installHref}
                onClick={() => setModalOpen(false)}
                className="font-medium text-fd-primary hover:underline"
              >
                {m.dlModalBlockedLink}
              </Link>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-fd-muted-foreground hover:text-fd-foreground"
              >
                {m.dlCancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
