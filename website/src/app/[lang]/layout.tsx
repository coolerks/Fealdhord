import '../global.css';
import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider';
import { Analytics } from '@vercel/analytics/react';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import {
  FUMADOCS_TRANSLATIONS,
  i18n,
  isLocale,
  LOCALE_ITEMS,
  localePath,
  OG_LOCALE,
  type Locale,
} from '@/lib/i18n';
import { getMessages } from '@/i18n';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fealdhord.vercel.app';

export function generateStaticParams() {
  return i18n.languages.map((lang) => ({ lang }));
}

export async function generateMetadata(props: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) return {};
  const m = getMessages(lang);

  const languages = Object.fromEntries(
    i18n.languages.map((code) => [code, localePath(code, '/')]),
  );

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: m.metaTitleDefault,
      template: m.metaTitleTemplate,
    },
    description: m.metaDescription,
    alternates: {
      canonical: './',
      languages,
    },
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[lang],
      siteName: m.brand,
      title: m.metaTitleDefault,
      description: m.ogDescription,
      images: [{ url: '/api/og', width: 1200, height: 630, alt: m.brand }],
    },
    twitter: {
      card: 'summary_large_image',
      title: m.brand,
      description: m.twitterDescription,
      images: ['/api/og'],
    },
  };
}

export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>;
  children: ReactNode;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider
          i18n={{
            locale,
            locales: LOCALE_ITEMS.map(({ locale: code, name }) => ({ locale: code, name })),
            translations: FUMADOCS_TRANSLATIONS[locale],
          }}
        >
          {children}
        </RootProvider>
        <Analytics />
      </body>
    </html>
  );
}
