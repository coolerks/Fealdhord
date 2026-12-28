import Link from 'next/link';
import { HeroDownloadActions } from '@/components/HeroDownloadActions';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export function HomeFooter({
  version,
  locale = i18n.defaultLanguage,
}: {
  version: string;
  locale?: Locale;
}) {
  const m = getMessages(locale);

  return (
    <div className="mt-8">
      <section className="mx-auto max-w-[1160px] px-5 pb-20 sm:px-8 sm:pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-[var(--fh-border)] bg-[var(--fh-subtle)]/75 px-6 py-16 text-center sm:px-12 sm:py-20">
          <div
            aria-hidden="true"
            className="fh-hero-wash pointer-events-none absolute inset-0"
          />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-editorial text-balance text-3xl font-semibold tracking-[-0.02em] text-[var(--fh-ink)] sm:text-4xl sm:leading-[1.2]">
              {m.footerHeading}
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-balance text-sm leading-[1.8] text-[var(--fh-muted)] sm:text-[15px]">
              {m.footerDesc}
            </p>
            <div className="mt-8">
              <HeroDownloadActions align="center" locale={locale} />
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--fh-border)]">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2.5 text-xs text-[var(--fh-muted)]">
            <img
              src="/appicon.png"
              alt=""
              width={20}
              height={20}
              className="size-5 rounded-[5px] ring-1 ring-black/[0.07] dark:ring-white/[0.12]"
            />
            <span className="font-medium text-[var(--fh-ink)]">{m.brand}</span>
            <span className="opacity-40">·</span>
            <span className="font-mono text-[11px]">v{version}</span>
          </div>

          <nav
            aria-label={m.footerNavAria}
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--fh-muted)]"
          >
            <Link
              href={localePath(locale, '/download')}
              className="transition-colors hover:text-[var(--fh-ink)]"
            >
              {m.footerDownload}
            </Link>
            <Link
              href={localePath(locale, '/docs')}
              className="transition-colors hover:text-[var(--fh-ink)]"
            >
              {m.footerDocs}
            </Link>
            <Link
              href={localePath(locale, '/docs/extensions/mcp-server')}
              className="transition-colors hover:text-[var(--fh-ink)]"
            >
              {m.footerMcp}
            </Link>
            <Link
              href={localePath(locale, '/changelog')}
              className="transition-colors hover:text-[var(--fh-ink)]"
            >
              {m.footerChangelog}
            </Link>
            <a
              href="https://github.com/coolerks/Fealdhord"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--fh-ink)]"
            >
              GitHub
            </a>
          </nav>

          <p className="font-mono text-[11px] text-[var(--fh-faint)]">
            © {new Date().getFullYear()} Fealdhord
          </p>
        </div>
      </footer>
    </div>
  );
}
