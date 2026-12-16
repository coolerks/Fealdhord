'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Laptop, ShieldCheck, Terminal } from 'lucide-react';

export type Channel = 'stable' | 'beta' | 'alpha';

export interface ReleaseAsset {
  name: string;
  platform: 'windows' | 'darwin' | 'linux';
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

const CHANNEL_META: Record<Channel, { label: string; desc: string }> = {
  stable: { label: '正式渠道 (Stable)', desc: '面向日常稳定使用' },
  beta: { label: '测试渠道 (Beta)', desc: '提前体验即将发布的特性' },
  alpha: { label: '预览渠道 (Alpha)', desc: '紧跟最新开发进展' },
};

const PLATFORM_LABELS: Record<string, string> = {
  darwin: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
};

const FORMAT_LABELS: Record<string, string> = {
  portable_zip: '免安装 ZIP',
  portable_exe: '免安装 EXE',
  setup_exe: 'Setup 安装包',
  msi: 'MSI 安装包',
  app_zip: 'App 压缩包 (.app.zip)',
  dmg: 'DMG 镜像',
  pkg: 'PKG 安装包',
  deb: 'Debian / Ubuntu (.deb)',
  rpm: 'Fedora / RHEL (.rpm)',
  pkg_tar_zst: 'Arch Linux (.pkg.tar.zst)',
  appimage: 'AppImage 免安装',
  tar_gz: '源码/二进制压缩包 (.tar.gz)',
};

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '-';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function detectPlatform(): 'darwin' | 'windows' | 'linux' {
  if (typeof navigator === 'undefined') return 'darwin';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return 'darwin';
}

export function DownloadCenter({ data }: { data: ReleasesPayload }) {
  const defaultChannel: Channel = data.channels.stable
    ? 'stable'
    : data.channels.beta
      ? 'beta'
      : 'alpha';

  const [channel, setChannel] = useState<Channel>(defaultChannel);
  const [platform, setPlatform] = useState<'darwin' | 'windows' | 'linux'>('darwin');
  const [copiedSha, setCopiedSha] = useState<string>('');

  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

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

  const copySha = async (sha: string) => {
    if (!sha) return;
    await navigator.clipboard.writeText(sha);
    setCopiedSha(sha);
    setTimeout(() => setCopiedSha(''), 1800);
  };

  return (
    <div className="space-y-8">
      {/* 渠道切换 */}
      <div className="grid gap-3 sm:grid-cols-3">
        {(['stable', 'beta', 'alpha'] as Channel[]).map((ch) => {
          const active = channel === ch;
          const ver = data.channels[ch];
          return (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-fd-primary bg-fd-primary/5 ring-1 ring-fd-primary'
                  : 'border-fd-border bg-fd-card hover:border-fd-foreground/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{CHANNEL_META[ch].label}</span>
                <span className="rounded-full border border-fd-border px-2 py-0.5 font-mono text-[11px] text-fd-muted-foreground">
                  {ver ? `v${ver}` : '暂无'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-fd-muted-foreground">{CHANNEL_META[ch].desc}</p>
            </button>
          );
        })}
      </div>

      {/* 当前选中版本与平台下载 */}
      {currentRelease ? (
        <div className="rounded-2xl border border-fd-border bg-fd-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-fd-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">{currentRelease.tag}</h2>
                <span className="rounded-md bg-fd-muted px-2 py-0.5 text-xs font-medium uppercase">
                  {currentRelease.release_channel}
                </span>
              </div>
              {currentRelease.published_at && (
                <p className="mt-1 text-xs text-fd-muted-foreground">
                  发布于 {new Date(currentRelease.published_at).toLocaleString('zh-CN')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/updates/${channel}.json`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-fd-border px-3 py-1.5 text-xs font-medium hover:bg-fd-muted"
              >
                <Terminal className="size-3.5" />
                查看清单 JSON
              </a>
              <a
                href={currentRelease.release_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-fd-border px-3 py-1.5 text-xs font-medium hover:bg-fd-muted"
              >
                <ExternalLink className="size-3.5" />
                GitHub Release
              </a>
            </div>
          </div>

          {/* 平台选项卡 */}
          <div className="mt-5 flex flex-wrap gap-2">
            {(['darwin', 'windows', 'linux'] as const).map((p) => {
              const count = currentRelease.assets.filter((a) => a.platform === p).length;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                    platform === p
                      ? 'border-fd-primary bg-fd-primary text-fd-primary-foreground'
                      : 'border-fd-border bg-fd-background text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  <Laptop className="size-3.5" />
                  {PLATFORM_LABELS[p]}
                  <span className="opacity-70">({count})</span>
                </button>
              );
            })}
          </div>

          {/* 资产列表 */}
          <div className="mt-4 divide-y divide-fd-border rounded-xl border border-fd-border bg-fd-background">
            {platformAssets.length === 0 ? (
              <div className="p-6 text-center text-xs text-fd-muted-foreground">
                该版本暂无 {PLATFORM_LABELS[platform]} 安装包。
              </div>
            ) : (
              platformAssets.map((asset) => (
                <div key={asset.name} className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">
                        {FORMAT_LABELS[asset.format] || asset.format}
                      </span>
                      <span className="rounded bg-fd-muted px-1.5 py-0.5 font-mono text-[11px]">
                        {asset.arch}
                      </span>
                      <span className="text-xs text-fd-muted-foreground">{formatBytes(asset.size)}</span>
                    </div>
                    <div className="mt-1 truncate font-mono text-xs text-fd-muted-foreground">{asset.name}</div>
                    {asset.sha256 && (
                      <button
                        type="button"
                        onClick={() => {
                          void copySha(asset.sha256);
                        }}
                        className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-fd-muted-foreground hover:text-fd-foreground"
                      >
                        <ShieldCheck className="size-3.5 text-emerald-500" />
                        <span>SHA-256: {asset.sha256.slice(0, 16)}…</span>
                        {copiedSha === asset.sha256 ? (
                          <Check className="size-3 text-emerald-500" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    )}
                  </div>

                  <a
                    href={asset.url}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-fd-primary px-4 py-2 text-xs font-medium text-fd-primary-foreground hover:opacity-90"
                  >
                    <Download className="size-3.5" />
                    下载
                  </a>
                </div>
              ))
            )}
          </div>

          {currentRelease.notes && (
            <details className="mt-5 rounded-xl border border-fd-border bg-fd-background p-4">
              <summary className="cursor-pointer text-xs font-semibold">查看本版更新日志</summary>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-fd-muted-foreground">
                {currentRelease.notes}
              </pre>
            </details>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-fd-border bg-fd-card p-8 text-center text-sm text-fd-muted-foreground">
          当前渠道尚未发布版本，可切换到 Alpha 渠道或前往{' '}
          <a
            href={`https://github.com/${data.repo}/releases`}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            GitHub Releases
          </a>{' '}
          查看。
        </div>
      )}
    </div>
  );
}
