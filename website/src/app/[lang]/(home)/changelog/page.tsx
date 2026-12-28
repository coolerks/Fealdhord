import type { Metadata } from 'next';
import Link from 'next/link';
import releasesData from '@/data/releases.json';
import type { ReleasesPayload } from '@/components/DownloadCenter';
import { localePath, resolveLocale } from '@/lib/i18n';
import { getMessages, type WebsiteMessages } from '@/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const m = getMessages(resolveLocale(lang));
  return {
    title: m.clMetaTitle,
    description: m.clMetaDesc,
  };
}

function renderNotes(notes: string, m: WebsiteMessages) {
  const lines = String(notes || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return <p className="text-sm text-fd-muted-foreground">{m.clDefaultNotes}</p>;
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
                {m.clCompare}
              </a>
            </p>
          );
        }
        return <p key={i}>{line}</p>;
      })}
    </div>
  );
}

export default async function ChangelogPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const m = getMessages(locale);
  const data = releasesData as unknown as ReleasesPayload;

  const channelBadge: Record<string, { label: string; cls: string }> = {
    stable: { label: m.dlChannelStable, cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
    beta: { label: m.dlChannelBeta, cls: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' },
    alpha: { label: m.dlChannelAlpha, cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{m.clHeading}</h1>
          <p className="mt-2 text-sm text-fd-muted-foreground">{m.clSubtitle}</p>
        </div>
        <Link
          href={localePath(locale, '/download')}
          className="inline-flex items-center rounded-xl bg-fd-primary px-4 py-2 text-xs font-medium text-fd-primary-foreground transition hover:opacity-90"
        >
          {m.clGoDownload}
        </Link>
      </div>

      {data.releases.length === 0 ? (
        <div className="rounded-2xl border border-fd-border bg-fd-card p-8 text-center text-sm text-fd-muted-foreground">
          {m.clEmpty}
        </div>
      ) : (
        <div className="space-y-6">
          {data.releases.map((rel) => {
            const badge = channelBadge[rel.release_channel] ?? channelBadge.alpha;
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
                      {new Date(rel.published_at).toLocaleDateString(locale)}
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
                <div className="mt-4">{renderNotes(rel.notes, m)}</div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
