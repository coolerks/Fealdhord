import type { Metadata } from 'next';
import Link from 'next/link';
import releasesData from '@/data/releases.json';
import type { ReleasesPayload } from '@/components/DownloadCenter';

export const metadata: Metadata = {
  title: '更新日志',
  description: '查看折栈 Fealdhord 各版本的新增功能、体验改进与问题修复记录。',
};

const CHANNEL_BADGE: Record<string, { label: string; cls: string }> = {
  stable: { label: '正式版', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  beta: { label: 'Beta', cls: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' },
  alpha: { label: 'Alpha', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
};

function renderNotes(notes: string) {
  const lines = String(notes || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return <p className="text-sm text-fd-muted-foreground">常规维护与体验优化。</p>;
  }

  return (
    <div className="space-y-2 text-sm leading-relaxed text-fd-muted-foreground">
      {lines.map((line, i) => {
        if (line.startsWith('### ') || line.startsWith('## ')) {
          return (
            <h3 key={i} className="pt-2 text-sm font-semibold text-fd-foreground">
              {line.replace(/^#+\s*/, '')}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <p key={i} className="pl-3 before:mr-2 before:text-fd-primary before:content-['•']">
              {line.slice(2)}
            </p>
          );
        }
        const urlMatch = line.match(/https?:\/\/\S+/);
        if (urlMatch) {
          const url = urlMatch[0];
          const prefix = line.slice(0, line.indexOf(url));
          return (
            <p key={i} className="text-xs">
              {prefix}
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-fd-primary hover:underline"
              >
                查看完整对比 →
              </a>
            </p>
          );
        }
        return <p key={i}>{line}</p>;
      })}
    </div>
  );
}

export default function ChangelogPage() {
  const data = releasesData as unknown as ReleasesPayload;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">更新日志</h1>
          <p className="mt-2 text-sm text-fd-muted-foreground">
            每次发布自动从 GitHub Releases 同步。你可以在应用内「设置 → 关于」切换更新渠道。
          </p>
        </div>
        <Link
          href="/download"
          className="inline-flex items-center rounded-xl bg-fd-primary px-4 py-2 text-xs font-medium text-fd-primary-foreground transition hover:opacity-90"
        >
          前往下载
        </Link>
      </div>

      {data.releases.length === 0 ? (
        <div className="rounded-2xl border border-fd-border bg-fd-card p-8 text-center text-sm text-fd-muted-foreground">
          暂无发布记录。
        </div>
      ) : (
        <div className="space-y-6">
          {data.releases.map((rel) => {
            const badge = CHANNEL_BADGE[rel.release_channel] ?? CHANNEL_BADGE.alpha;
            return (
              <article
                key={rel.tag}
                className="rounded-2xl border border-fd-border bg-fd-card p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fd-border/70 pb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-mono text-lg font-bold">v{rel.version}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-fd-muted-foreground">
                    <time dateTime={rel.published_at}>
                      {new Date(rel.published_at).toLocaleDateString('zh-CN')}
                    </time>
                    <a
                      href={rel.release_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-fd-primary hover:underline"
                    >
                      GitHub Release
                    </a>
                  </div>
                </div>
                <div className="mt-4">{renderNotes(rel.notes)}</div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
