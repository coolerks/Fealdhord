'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { track } from '@vercel/analytics';
import { ArrowUpRight, Download } from 'lucide-react';
import releasesData from '@/data/releases.json';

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
  tone = 'riso',
}: {
  tone?: 'riso' | 'night';
}) {
  const [platform, setPlatform] = useState<PlatformKey | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

  const recommended = useMemo(() => {
    if (!platform) return null;
    return pickRecommendedAsset(platform);
  }, [platform]);

  const primaryLabel = platform
    ? `下载 ${PLATFORM_LABEL[platform]} 版`
    : '免费下载折栈';

  const isNight = tone === 'night';

  const primaryClass = isNight
    ? 'inline-flex h-11 items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#edf1f7] bg-[#edf1f7] px-5.5 text-sm font-semibold text-[#0d111a] shadow-[3px_3px_0_0_#f6c453] transition hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_0_#f6c453]'
    : 'riso-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5.5 text-sm font-semibold';

  const secondaryClass = isNight
    ? 'inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-white/25 px-4.5 text-sm font-medium text-[#dce3f0] transition hover:border-white/50 hover:text-white'
    : 'inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-[var(--riso-line-strong)] bg-[var(--riso-surface)] px-4.5 text-sm font-medium text-[var(--riso-ink)] transition hover:border-[var(--riso-ink)]';

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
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
        <Link href="/download" className={primaryClass}>
          <Download className="size-4" />
          <span>{primaryLabel}</span>
        </Link>
      )}

      <Link href="/download" className={secondaryClass}>
        <span>全部平台与校验</span>
        <ArrowUpRight className="size-3.5 opacity-70" />
      </Link>
    </div>
  );
}
