'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { track } from '@vercel/analytics';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';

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

const CHANNEL_LABEL: Record<Channel, string> = {
  stable: '正式版',
  beta: 'Beta 测试版',
  alpha: 'Alpha 预览版',
};

const PLATFORM_META: Record<
  PlatformKey,
  {
    label: string;
    recommendedFormat: string;
    recommendedExt: string;
    installAnchor: string;
    gatekeeperHint: string;
  }
> = {
  darwin: {
    label: 'macOS',
    recommendedFormat: 'dmg',
    recommendedExt: '.dmg',
    installAnchor: '/docs/getting-started/install#macos',
    gatekeeperHint: '当前尚未购买 Apple 开发者证书，首次打开如提示“无法打开”或“已损坏”，请查看 1 分钟解决步骤。',
  },
  windows: {
    label: 'Windows',
    recommendedFormat: 'setup_exe',
    recommendedExt: 'Setup.exe',
    installAnchor: '/docs/getting-started/install#windows',
    gatekeeperHint: '首次运行如触发 Windows SmartScreen 拦截，点击“更多信息 → 仍要运行”即可安装。',
  },
  linux: {
    label: 'Linux',
    recommendedFormat: 'appimage',
    recommendedExt: '.AppImage',
    installAnchor: '/docs/getting-started/install#linux',
    gatekeeperHint: '如运行异常或提示缺少 WebKitGTK，请查看各发行版依赖安装命令。',
  },
};

const FORMAT_INFO: Record<string, { label: string; when: string }> = {
  setup_exe: {
    label: 'Setup 安装程序 (.exe)',
    when: '大多数 Windows 用户首选，自动创建桌面和开始菜单快捷方式',
  },
  msi: {
    label: 'MSI 安装包 (.msi)',
    when: '适合企业批量静默部署、组策略或系统管理员统一分发',
  },
  portable_exe: {
    label: '免安装单文件 (.exe)',
    when: '无需安装、双击即用，适合 U 盘随身携带或无管理员权限的电脑',
  },
  portable_zip: {
    label: '免安装便携包 (.zip)',
    when: '解压到任意目录即可运行，不写入系统安装目录',
  },
  dmg: {
    label: 'DMG 磁盘镜像 (.dmg)',
    when: '大多数 macOS 用户首选，打开后拖入「应用程序」即可',
  },
  pkg: {
    label: 'PKG 安装向导 (.pkg)',
    when: '适合习惯安装向导，或需要命令行 / MDM 自动化部署的场景',
  },
  app_zip: {
    label: 'App 压缩包 (.app.zip)',
    when: '直接解压得到折栈.app，适合脚本替换或自定义存放位置',
  },
  appimage: {
    label: 'AppImage 通用免安装 (.AppImage)',
    when: '跨发行版免安装运行，赋予可执行权限即可直接启动',
  },
  deb: {
    label: 'Debian / Ubuntu 安装包 (.deb)',
    when: '适用于 Ubuntu、Debian、Linux Mint、Pop!_OS 等 APT 发行版',
  },
  rpm: {
    label: 'Fedora / RHEL 安装包 (.rpm)',
    when: '适用于 Fedora、RHEL、openSUSE、Rocky Linux 等 RPM 发行版',
  },
  pkg_tar_zst: {
    label: 'Arch Linux 安装包 (.pkg.tar.zst)',
    when: '适用于 Arch Linux、Manjaro、EndeavourOS 等 pacman 发行版',
  },
  tar_gz: {
    label: '通用压缩包 (.tar.gz)',
    when: '包含二进制与桌面图标文件，适合手动安装或自定义目录',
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

const ARCH_LABELS: Record<string, { title: string; desc: string }> = {
  arm64: { title: 'ARM64', desc: 'Apple Silicon / ARM64 设备' },
  amd64: { title: 'x64 (amd64)', desc: '常见 64 位 Intel / AMD 处理器' },
  universal: { title: '通用包 (Universal)', desc: '同时支持 Apple Silicon 与 Intel Mac' },
  '386': { title: 'x86 (32 位)', desc: '32 位旧设备' },
};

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
  return (
    pool.find((a) => a.arch === (prefersArm64 && platform === 'windows' ? 'amd64' : 'amd64')) ??
    pool[0]
  );
}

export function DownloadCenter({ data }: { data: ReleasesPayload }) {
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
      // 忽略剪贴板权限拒绝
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
      // 忽略本地无分析上报环境
    }
  };

  const isPrereleaseOnly = !data.channels.stable;
  const meta = PLATFORM_META[platform];

  return (
    <div className="space-y-8">
      {/* 移动端访问提示 */}
      {isMobile && (
        <div className="flex flex-col gap-3 rounded-2xl border border-fd-border bg-fd-muted/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 size-5 shrink-0 text-fd-primary" />
            <div>
              <p className="text-sm font-semibold">折栈是桌面应用</p>
              <p className="mt-0.5 text-xs text-fd-muted-foreground">
                支持 macOS、Windows 与 Linux。你可以复制下载页链接发送到电脑上安装。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const url =
                typeof window !== 'undefined'
                  ? window.location.href
                  : 'https://fealdhord.vercel.app/download';
              void copyText('page-url', url);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-fd-primary px-4 py-2 text-xs font-medium text-fd-primary-foreground"
          >
            {copiedKey === 'page-url' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copiedKey === 'page-url' ? '已复制链接' : '复制下载链接'}
          </button>
        </div>
      )}

      {/* 预发布阶段明确提示（绝不把 Alpha 伪装成正式版） */}
      {currentRelease && currentRelease.release_channel !== 'stable' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              当前提供的是 {CHANNEL_LABEL[currentRelease.release_channel]}（v{currentRelease.version}）
            </p>
            <p className="text-xs leading-relaxed text-fd-muted-foreground">
              {isPrereleaseOnly
                ? '正式版（Stable）正在打磨中。预览版已包含完整阅读与 AI 功能，但升级前建议留意更新日志。'
                : '你可以在下方切换回正式版渠道。'}
            </p>
          </div>
        </div>
      )}

      {/* 仅在存在多个可用渠道时展示渠道切换（不渲染“暂无”空卡片） */}
      {availableChannels.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-fd-muted-foreground">更新渠道：</span>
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
                <span>{CHANNEL_LABEL[ch]}</span>
                <span className="font-mono opacity-80">v{data.channels[ch]}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 顶部推荐下载主卡片 */}
      <section className="rounded-2xl border border-fd-border bg-fd-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-fd-border/70 pb-5">
          {/* 平台切换 */}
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
                      ? 'bg-fd-background text-fd-foreground shadow-xs'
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
                发布于 {new Date(currentRelease.published_at).toLocaleDateString('zh-CN')}
              </span>
              <Link href="/changelog" className="font-medium text-fd-primary hover:underline">
                查看更新日志 →
              </Link>
            </div>
          )}
        </div>

        {/* 主推荐操作区 */}
        {currentRelease && recommendedAsset ? (
          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-fd-primary/10 px-2.5 py-0.5 text-xs font-medium text-fd-primary">
                  {meta.label} 推荐下载
                </span>
                <span className="font-mono text-xs text-fd-muted-foreground">
                  v{currentRelease.version}
                </span>
                {currentRelease.release_channel !== 'stable' && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    {CHANNEL_LABEL[currentRelease.release_channel]}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                下载折栈 {meta.label} 版（{FORMAT_SHORT_EXT[recommendedAsset.format] ?? meta.recommendedExt}）
              </h2>

              <p className="max-w-xl text-sm text-fd-muted-foreground">
                {FORMAT_INFO[recommendedAsset.format]?.when ?? '开箱即用的桌面安装包，无需额外配置。'}
              </p>

              {/* 按钮下方：版本、大小与 SHA-256 */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-fd-muted-foreground">
                <span>
                  版本：<strong className="font-mono text-fd-foreground">v{currentRelease.version}</strong>
                </span>
                <span>
                  大小：<strong className="text-fd-foreground">{formatBytes(recommendedAsset.size)}</strong>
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
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-fd-primary px-6 py-3.5 text-sm font-semibold text-fd-primary-foreground shadow-sm transition hover:opacity-90"
              >
                <Download className="size-4" />
                <span>
                  {currentRelease.release_channel === 'stable'
                    ? `立即下载 (${FORMAT_SHORT_EXT[recommendedAsset.format] ?? meta.recommendedExt})`
                    : `下载预览版 (${FORMAT_SHORT_EXT[recommendedAsset.format] ?? meta.recommendedExt})`}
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
            当前平台暂未找到安装包，请前往{' '}
            <a
              href={`https://github.com/${data.repo}/releases`}
              target="_blank"
              rel="noreferrer"
              className="text-fd-primary underline"
            >
              GitHub Releases
            </a>{' '}
            查看。
          </div>
        )}

        {/* 首次打开快速操作步骤（直接展示，无需跳转即可解决拦截） */}
        <div className="mt-6 rounded-xl border border-fd-border/80 bg-fd-muted/35 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-fd-foreground">
              <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{meta.label} 首次打开快速指引</span>
            </div>
            <Link
              href={meta.installAnchor}
              className="font-medium text-fd-primary hover:underline"
            >
              完整安装说明 →
            </Link>
          </div>

          {platform === 'darwin' && (
            <div className="mt-3 space-y-2 text-fd-muted-foreground">
              <p>因暂未购买 Apple 开发者证书，首次打开若提示「无法打开」或「已损坏」：</p>
              <ol className="list-decimal space-y-1 pl-4">
                <li>将「折栈」拖入「应用程序（Applications）」后，<strong>右键</strong>点击「折栈」→ 选择「打开」→「仍要打开」。</li>
                <li>若仍提示「已损坏」，打开终端执行以下命令清除下载隔离属性后再启动：</li>
              </ol>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-fd-border bg-fd-background px-3 py-2 font-mono text-[11px] text-fd-foreground">
                <code className="overflow-x-auto">xattr -cr /Applications/折栈.app</code>
                <button
                  type="button"
                  onClick={() => void copyText('mac-xattr', 'xattr -cr /Applications/折栈.app')}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
                >
                  {copiedKey === 'mac-xattr' ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  <span>{copiedKey === 'mac-xattr' ? '已复制' : '复制'}</span>
                </button>
              </div>
            </div>
          )}

          {platform === 'windows' && (
            <div className="mt-3 space-y-2 text-fd-muted-foreground">
              <p>因暂未购买 Windows 代码签名证书，首次运行若弹出蓝色 SmartScreen 警告：</p>
              <ol className="list-decimal space-y-1 pl-4">
                <li>点击弹窗正文下方的 <strong>「更多信息」</strong>；</li>
                <li>点击右下角出现的 <strong>「仍要运行」</strong> 即可正常安装，后续启动不会再次拦截。</li>
              </ol>
            </div>
          )}

          {platform === 'linux' && (
            <div className="mt-3 space-y-2 text-fd-muted-foreground">
              <p>AppImage 下载后赋予执行权限即可启动；如提示缺少 WebKitGTK 运行库可按发行版安装：</p>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-fd-border bg-fd-background px-3 py-2 font-mono text-[11px] text-fd-foreground">
                <code className="overflow-x-auto">chmod +x Fealdhord-*-linux-*.AppImage &amp;&amp; ./Fealdhord-*-linux-*.AppImage</code>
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
                  <span>{copiedKey === 'linux-run' ? '已复制' : '复制'}</span>
                </button>
              </div>
              <p className="text-[11px]">
                Ubuntu/Debian：<code className="rounded bg-fd-background px-1">sudo apt install libwebkit2gtk-4.1-0</code> ·
                Fedora：<code className="rounded bg-fd-background px-1">sudo dnf install webkit2gtk4.1</code> ·
                Arch：<code className="rounded bg-fd-background px-1">sudo pacman -S webkit2gtk-4.1</code>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 其他格式（折叠，每项附一句“何时选它”） */}
      {otherAssets.length > 0 && (
        <details className="group rounded-2xl border border-fd-border bg-fd-card">
          <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-sm font-medium select-none">
            <span>
              其他 {meta.label} 安装格式（{otherAssets.length} 项）
            </span>
            <ChevronDown className="size-4 text-fd-muted-foreground transition group-open:rotate-180" />
          </summary>
          <div className="divide-y divide-fd-border/70 border-t border-fd-border/70 px-6 pb-2">
            {otherAssets.map((asset) => {
              const info = FORMAT_INFO[asset.format] ?? {
                label: asset.format,
                when: '标准安装包',
              };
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
                    下载
                  </a>
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* 选择系统架构 / 发行版弹窗 */}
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
                  选择你的 {meta.label} 芯片与版本
                </h3>
                <p className="mt-1 text-xs text-fd-muted-foreground">
                  版本 v{currentRelease.version} · {CHANNEL_LABEL[currentRelease.release_channel]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground"
                aria-label="关闭弹窗"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Linux 额外选择发行版 / 包格式 */}
            {platform === 'linux' && linuxFormatsAvailable.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-fd-muted-foreground">选择发行版格式</p>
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
                        ? 'AppImage（推荐）'
                        : fmt === 'deb'
                          ? 'Ubuntu / Debian (.deb)'
                          : fmt === 'rpm'
                            ? 'Fedora / RHEL (.rpm)'
                            : fmt === 'pkg_tar_zst'
                              ? 'Arch (.pkg.tar.zst)'
                              : '通用 (.tar.gz)'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 架构下载列表 */}
            <div className="mt-4 space-y-2.5">
              {modalAssets.map((asset) => {
                const archMeta = ARCH_LABELS[asset.arch] ?? {
                  title: asset.arch,
                  desc: '',
                };
                const title =
                  platform === 'darwin' && asset.arch === 'arm64'
                    ? 'Apple Silicon'
                    : platform === 'darwin' && asset.arch === 'amd64'
                      ? 'Intel 芯片 Mac (x64)'
                      : archMeta.title;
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
                            推荐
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
              <p className="mt-3 text-[11px] text-fd-muted-foreground">
                注：当前仅提供 64 位（x64 / ARM64）版本，不再支持 32 位（x86）Windows。
              </p>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-fd-border/70 pt-3 text-xs">
              <Link
                href={meta.installAnchor}
                onClick={() => setModalOpen(false)}
                className="font-medium text-fd-primary hover:underline"
              >
                首次打开被拦截怎么办？→
              </Link>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-fd-muted-foreground hover:text-fd-foreground"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
