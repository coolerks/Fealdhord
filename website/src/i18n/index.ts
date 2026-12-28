import zhHans from './locales/zh-Hans.json';
import zhHant from './locales/zh-Hant.json';
import en from './locales/en.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import de from './locales/de.json';
import pt from './locales/pt.json';
import ru from './locales/ru.json';
import type { Locale } from '@/lib/i18n';

export type WebsiteMessages = typeof zhHans;

const CATALOG: Record<Locale, WebsiteMessages> = {
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  en,
  ja,
  ko,
  es,
  fr,
  de,
  pt,
  ru,
};

export function getMessages(locale: Locale): WebsiteMessages {
  return CATALOG[locale] ?? zhHans;
}

export function formatMessage(
  template: string,
  values?: Record<string, string | number>,
): string {
  if (!values) return template;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : `{{${key}}}`,
  );
}
