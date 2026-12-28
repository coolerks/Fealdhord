import { defineI18n } from 'fumadocs-core/i18n';
import type { Translations } from 'fumadocs-ui/i18n';

export const i18n = defineI18n({
  defaultLanguage: 'zh-Hans',
  languages: ['zh-Hans', 'en', 'zh-Hant', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru'],
  hideLocale: 'default-locale',
  parser: 'dot',
  fallbackLanguage: 'zh-Hans',
});

export type Locale = (typeof i18n.languages)[number];

export interface WebsiteLocaleItem {
  locale: Locale;
  name: string;
  keywords: string[];
}

export const LOCALE_ITEMS: WebsiteLocaleItem[] = [
  { locale: 'en', name: 'English', keywords: ['en', 'English', '英语'] },
  { locale: 'zh-Hans', name: '简体中文', keywords: ['zh-Hans', 'Simplified Chinese', '简体中文'] },
  { locale: 'zh-Hant', name: '繁體中文', keywords: ['zh-Hant', 'Traditional Chinese', '繁体中文'] },
  { locale: 'ja', name: '日本語', keywords: ['ja', 'Japanese', '日语'] },
  { locale: 'ko', name: '한국어', keywords: ['ko', 'Korean', '韩语'] },
  { locale: 'es', name: 'Español', keywords: ['es', 'Spanish', '西班牙语'] },
  { locale: 'fr', name: 'Français', keywords: ['fr', 'French', '法语'] },
  { locale: 'de', name: 'Deutsch', keywords: ['de', 'German', '德语'] },
  { locale: 'pt', name: 'Português', keywords: ['pt', 'Portuguese', '葡萄牙语'] },
  { locale: 'ru', name: 'Русский', keywords: ['ru', 'Russian', '俄语'] },
];

export const OG_LOCALE: Record<Locale, string> = {
  'zh-Hans': 'zh_CN',
  'zh-Hant': 'zh_TW',
  en: 'en_US',
  ja: 'ja_JP',
  ko: 'ko_KR',
  es: 'es_ES',
  fr: 'fr_FR',
  de: 'de_DE',
  pt: 'pt_BR',
  ru: 'ru_RU',
};

export function isLocale(value: string): value is Locale {
  return (i18n.languages as readonly string[]).includes(value);
}

export function resolveLocale(value?: string): Locale {
  if (value && isLocale(value)) return value;
  return i18n.defaultLanguage;
}

export function localePath(locale: Locale, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (locale === i18n.defaultLanguage) {
    return normalized;
  }
  if (normalized === '/') {
    return `/${locale}`;
  }
  if (normalized.startsWith('/#')) {
    return `/${locale}${normalized.slice(1)}`;
  }
  return `/${locale}${normalized}`;
}

export function stripLocaleFromPath(pathname: string): string {
  for (const lang of i18n.languages) {
    if (pathname === `/${lang}`) return '/';
    if (pathname.startsWith(`/${lang}/`)) return pathname.slice(lang.length + 1);
  }
  return pathname || '/';
}

export const FUMADOCS_TRANSLATIONS: Record<Locale, Partial<Translations>> = {
  'zh-Hans': {
    search: '搜索文档',
    searchNoResult: '没有找到相关结果',
    toc: '本页目录',
    tocNoHeadings: '本页无标题',
    lastUpdate: '最后更新于',
    chooseLanguage: '选择语言',
    nextPage: '下一页',
    previousPage: '上一页',
    chooseTheme: '切换主题',
    editOnGithub: '在 GitHub 上编辑此页',
  },
  'zh-Hant': {
    search: '搜尋文件',
    searchNoResult: '找不到相關結果',
    toc: '本頁目錄',
    tocNoHeadings: '本頁無標題',
    lastUpdate: '最後更新於',
    chooseLanguage: '選擇語言',
    nextPage: '下一頁',
    previousPage: '上一頁',
    chooseTheme: '切換主題',
    editOnGithub: '在 GitHub 上編輯此頁',
  },
  en: {
    search: 'Search docs',
    searchNoResult: 'No results found',
    toc: 'On this page',
    tocNoHeadings: 'No headings',
    lastUpdate: 'Last updated on',
    chooseLanguage: 'Choose language',
    nextPage: 'Next page',
    previousPage: 'Previous page',
    chooseTheme: 'Choose theme',
    editOnGithub: 'Edit this page on GitHub',
  },
  ja: {
    search: 'ドキュメントを検索',
    searchNoResult: '該当する結果がありません',
    toc: 'このページの内容',
    tocNoHeadings: '見出しはありません',
    lastUpdate: '最終更新日',
    chooseLanguage: '言語を選択',
    nextPage: '次のページ',
    previousPage: '前のページ',
    chooseTheme: 'テーマを選択',
    editOnGithub: 'GitHub でこのページを編集',
  },
  ko: {
    search: '문서 검색',
    searchNoResult: '검색 결과가 없습니다',
    toc: '이 페이지 목차',
    tocNoHeadings: '제목 없음',
    lastUpdate: '마지막 업데이트',
    chooseLanguage: '언어 선택',
    nextPage: '다음 페이지',
    previousPage: '이전 페이지',
    chooseTheme: '테마 선택',
    editOnGithub: 'GitHub에서 이 페이지 편집',
  },
  es: {
    search: 'Buscar en la documentación',
    searchNoResult: 'No se encontraron resultados',
    toc: 'En esta página',
    tocNoHeadings: 'Sin encabezados',
    lastUpdate: 'Última actualización',
    chooseLanguage: 'Elegir idioma',
    nextPage: 'Página siguiente',
    previousPage: 'Página anterior',
    chooseTheme: 'Elegir tema',
    editOnGithub: 'Editar esta página en GitHub',
  },
  fr: {
    search: 'Rechercher dans la documentation',
    searchNoResult: 'Aucun résultat trouvé',
    toc: 'Sur cette page',
    tocNoHeadings: 'Aucun titre',
    lastUpdate: 'Dernière mise à jour',
    chooseLanguage: 'Choisir la langue',
    nextPage: 'Page suivante',
    previousPage: 'Page précédente',
    chooseTheme: 'Choisir le thème',
    editOnGithub: 'Modifier cette page sur GitHub',
  },
  de: {
    search: 'Dokumentation durchsuchen',
    searchNoResult: 'Keine Ergebnisse gefunden',
    toc: 'Auf dieser Seite',
    tocNoHeadings: 'Keine Überschriften',
    lastUpdate: 'Zuletzt aktualisiert am',
    chooseLanguage: 'Sprache wählen',
    nextPage: 'Nächste Seite',
    previousPage: 'Vorherige Seite',
    chooseTheme: 'Design wählen',
    editOnGithub: 'Diese Seite auf GitHub bearbeiten',
  },
  pt: {
    search: 'Pesquisar na documentação',
    searchNoResult: 'Nenhum resultado encontrado',
    toc: 'Nesta página',
    tocNoHeadings: 'Sem títulos',
    lastUpdate: 'Última atualização em',
    chooseLanguage: 'Escolher idioma',
    nextPage: 'Próxima página',
    previousPage: 'Página anterior',
    chooseTheme: 'Escolher tema',
    editOnGithub: 'Editar esta página no GitHub',
  },
  ru: {
    search: 'Поиск по документации',
    searchNoResult: 'Ничего не найдено',
    toc: 'На этой странице',
    tocNoHeadings: 'Нет заголовков',
    lastUpdate: 'Последнее обновление',
    chooseLanguage: 'Выбрать язык',
    nextPage: 'Следующая страница',
    previousPage: 'Предыдущая страница',
    chooseTheme: 'Выбрать тему',
    editOnGithub: 'Редактировать эту страницу на GitHub',
  },
};
