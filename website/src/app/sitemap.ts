import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { i18n, localePath } from '@/lib/i18n';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fealdhord.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const lang of i18n.languages) {
    entries.push(
      { url: `${SITE_URL}${localePath(lang, '/')}`, lastModified: now, changeFrequency: 'weekly', priority: lang === i18n.defaultLanguage ? 1 : 0.9 },
      { url: `${SITE_URL}${localePath(lang, '/download')}`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
      { url: `${SITE_URL}${localePath(lang, '/changelog')}`, lastModified: now, changeFrequency: 'daily', priority: 0.75 },
    );

    for (const page of source.getPages(lang)) {
      entries.push({
        url: `${SITE_URL}${page.url}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }
  }

  return entries;
}
