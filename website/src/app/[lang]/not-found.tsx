'use client';

import Link from 'next/link';
import { BookOpen, Download, Home, Search } from 'lucide-react';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { localePath, resolveLocale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export default function NotFound() {
  const { locale: ctxLocale } = useI18n();
  const locale = resolveLocale(ctxLocale);
  const m = getMessages(locale);

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm font-semibold text-fd-primary">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{m.nfTitle}</h1>
      <p className="mt-2 text-sm text-fd-muted-foreground">
        {m.nfDescBefore}
        <kbd className="rounded border border-fd-border px-1.5 py-0.5 font-mono text-xs">
          ⌘/Ctrl + K
        </kbd>
        {m.nfDescAfter}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={localePath(locale, '/')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
        >
          <Home className="size-4" />
          {m.nfHome}
        </Link>
        <Link
          href={localePath(locale, '/docs')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-fd-border bg-fd-card px-4 py-2 text-sm font-medium hover:bg-fd-muted"
        >
          <BookOpen className="size-4" />
          {m.nfDocs}
        </Link>
        <Link
          href={localePath(locale, '/download')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-fd-border bg-fd-card px-4 py-2 text-sm font-medium hover:bg-fd-muted"
        >
          <Download className="size-4" />
          {m.nfDownload}
        </Link>
      </div>

      <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-fd-muted-foreground">
        <Search className="size-3.5" />
        {m.nfHelpPrefix}
        <Link href={localePath(locale, '/docs/troubleshooting')} className="text-fd-primary underline">
          {m.nfHelpLink}
        </Link>
      </p>
    </main>
  );
}
