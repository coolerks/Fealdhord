import type { Metadata } from 'next';
import releasesData from '@/data/releases.json';
import { DownloadCenter, type ReleasesPayload } from '@/components/DownloadCenter';
import { resolveLocale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const m = getMessages(resolveLocale(lang));
  return {
    title: m.dlMetaTitle,
    description: m.dlMetaDesc,
  };
}

export default async function DownloadPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  const m = getMessages(locale);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{m.dlPageTitle}</h1>
        <p className="mt-2 text-sm text-fd-muted-foreground">{m.dlPageSubtitle}</p>
      </div>

      <DownloadCenter data={releasesData as ReleasesPayload} locale={locale} />
    </main>
  );
}
