import Link from 'next/link';
import { HeroDownloadActions } from '@/components/HeroDownloadActions';
import { InkNightScroll } from '@/components/InkWashArtwork';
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
    <div className="relative isolate overflow-hidden border-t border-white/10 bg-[#0a1014] text-[#edeee9]">
      <section className="mx-auto max-w-[1200px] px-5 pt-24 pb-8 text-center sm:px-8 sm:pt-32">
        <p className="font-ink text-xs tracking-[0.24em] text-[#5ca6c2]">
          {m.footerEyebrow}
        </p>
        <h2 className="font-ink mx-auto mt-4 max-w-2xl text-balance text-3xl font-semibold tracking-[0.04em] text-[#f4f6f1] sm:text-5xl sm:leading-[1.2]">
          {m.footerHeading}
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-balance text-sm leading-[1.9] text-[#91a0a5]">
          {m.footerDesc}
        </p>
        <div className="mt-9">
          <HeroDownloadActions tone="night" align="center" locale={locale} />
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1440px]">
        <InkNightScroll className="block h-[160px] w-full sm:h-[210px]" />
      </div>

      <footer className="border-t border-white/10 bg-[#080d10]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row sm:px-8">
          <div className="flex items-center gap-3 text-xs text-[#84959b]">
            <span className="inline-flex size-5 items-center justify-center rounded-[2px] border border-[#e26354] font-ink text-[10px] text-[#e26354]">
              {m.sealMark}
            </span>
            <span className="font-ink tracking-[0.12em] text-[#d6dedb]">{m.brand}</span>
            <span className="opacity-40">·</span>
            <span className="font-mono text-[11px]">v{version}</span>
          </div>

          <nav
            aria-label={m.footerNavAria}
            className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 font-ink text-xs tracking-[0.08em] text-[#9eb0b5]"
          >
            <Link href={localePath(locale, '/download')} className="transition-colors hover:text-white">
              {m.footerDownload}
            </Link>
            <Link href={localePath(locale, '/docs')} className="transition-colors hover:text-white">
              {m.footerDocs}
            </Link>
            <Link
              href={localePath(locale, '/docs/extensions/mcp-server')}
              className="transition-colors hover:text-white"
            >
              {m.footerMcp}
            </Link>
            <Link href={localePath(locale, '/changelog')} className="transition-colors hover:text-white">
              {m.footerChangelog}
            </Link>
            <a
              href="https://github.com/coolerks/Fealdhord"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-white"
            >
              GitHub
            </a>
          </nav>

          <p className="font-mono text-[11px] text-[#5e7076]">
            © {new Date().getFullYear()} FEALDHORD
          </p>
        </div>
      </footer>
    </div>
  );
}
