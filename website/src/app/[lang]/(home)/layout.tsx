import type { ReactNode } from 'react';
import { HomeHeader } from '@/components/HomeHeader';
import { resolveLocale } from '@/lib/i18n';

export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>;
  children: ReactNode;
}) {
  const { lang } = await params;
  const locale = resolveLocale(lang);

  return (
    <div className="flex min-h-screen flex-col">
      <HomeHeader locale={locale} />
      <div className="flex-1">{children}</div>
    </div>
  );
}
