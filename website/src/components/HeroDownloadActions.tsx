'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { track } from '@vercel/analytics';
import { ArrowUpRight, Download } from 'lucide-react';
import releasesData from '@/data/releases.json';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { formatMessage, getMessages } from '@/i18n';

type PlatformKey = 'darwin' | 'windows' | 'linux';

interface AssetItem {
  name: string;
  platform: string;
  arch: string;
  format: string;
  url: string;
}

const PLATFORM_LABEL: Record<PlatformKey, string> = {
  darwin: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
};

const FORMAT_PRIORITY: Record<PlatformKey, string[]> = {
  darwin: ['dmg', 'app_zip', 'pkg'],
  windows: ['setup_exe', 'portable_zip', 'portable_exe', 'msi'],
  linux: ['appimage', 'deb', 'rpm', 'tar_gz'],
};

function detectPlatform(): PlatformKey {
  if (typeof navigator === 'undefined') return 'darwin';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'darwin';
}

function pickRecommendedAsset(platform: PlatformKey): AssetItem | null {
  const latestVersion =
    releasesData.channels?.stable ||
    releasesData.channels?.beta ||
    releasesData.channels?.alpha;
  const release =
    releasesData.releases.find((r) => r.version === latestVersion) ??
    releasesData.releases[0];
  if (!release) return null;

  const candidates = release.assets.filter((a) => a.platform === platform);
  if (candidates.length === 0) return null;

  for (const fmt of FORMAT_PRIORITY[platform]) {
    const match = candidates.find((a) => a.format === fmt);
    if (match) return match;
  }
  return candidates[0] ?? null;
}

export function HeroDownloadActions({
  align = 'center',
  locale = i18n.defaultLanguage,
}: {
  tone?: 'default' | 'ink' | 'night';
  align?: 'left' | 'center';
  locale?: Locale;
}) {
  const [platform, setPlatform] = useState<PlatformKey | null>(null);
  const m = getMessages(locale);

  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

  const recommended = useMemo(() => {
    if (!platform) return null;
    return pickRecommendedAsset(platform);
  }, [platform]);

  const primaryLabel = platform
    ? formatMessage(m.heroDownloadPlatform, { platform: PLATFORM_LABEL[platform] })
    : m.heroDownloadFree;

  const downloadHref = localePath(locale, '/download');

  const primaryClass =
    'fh-btn-primary inline-flex h-11 items-center justify-center gap-2 px-5 text-sm font-medium';

  const secondaryClass =
    'fh-btn-secondary inline-flex h-11 items-center justify-center gap-1.5 px-4 text-sm font-medium';

  return (
    <div
      className={`flex flex-wrap items-center gap-3 ${
        align === 'left' ? 'justify-start' : 'justify-center'
      }`}
    >
      {recommended ? (
        <a
          href={recommended.url}
          onClick={() => {
            try {
              track('hero_direct_download', {
                platform: recommended.platform,
                format: recommended.format,
              });
            } catch {
              // ignore
            }
          }}
          className={primaryClass}
        >
          <Download className="size-4" />
          <span>{primaryLabel}</span>
        </a>
      ) : (
        <Link href={downloadHref} className={primaryClass}>
          <Download className="size-4" />
          <span>{primaryLabel}</span>
        </Link>
      )}

      <Link href={downloadHref} className={secondaryClass}>
        <span>{m.heroAllPlatforms}</span>
        <ArrowUpRight className="size-4 opacity-60" />
      </Link>
    </div>
  );
}
