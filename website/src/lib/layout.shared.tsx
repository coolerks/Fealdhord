import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { i18n, localePath, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

export function baseOptions(locale: Locale = i18n.defaultLanguage): BaseLayoutProps {
  const m = getMessages(locale);

  return {
    i18n: true,
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <img
            src="/appicon.png"
            alt={m.brand}
            className="size-6 rounded-md"
          />
          <span>{m.brand}</span>
        </span>
      ),
      url: localePath(locale, '/'),
    },
    links: [
      {
        text: m.docsLinkDownload,
        url: localePath(locale, '/download'),
      },
      {
        text: m.docsLinkDocs,
        url: localePath(locale, '/docs'),
      },
      {
        text: m.docsLinkChangelog,
        url: localePath(locale, '/changelog'),
      },
      {
        text: 'GitHub',
        url: 'https://github.com/coolerks/Fealdhord',
        external: true,
      },
    ],
  };
}
