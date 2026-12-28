import fs from 'node:fs';
import path from 'node:path';
import type { InferPageType } from 'fumadocs-core/source';
import { source } from './source';
import { i18n, type Locale } from './i18n';

const DOCS_ROOT = path.resolve(process.cwd(), 'content', 'docs');

export function resolveMdxPath(slugs: string[] = [], locale?: Locale): string | null {
  const candidates: string[] = [];
  if (locale && locale !== i18n.defaultLanguage) {
    if (slugs.length === 0) {
      candidates.push(path.join(DOCS_ROOT, `index.${locale}.mdx`));
    } else {
      candidates.push(
        `${path.join(DOCS_ROOT, ...slugs)}.${locale}.mdx`,
        path.join(DOCS_ROOT, ...slugs, `index.${locale}.mdx`),
      );
    }
  }
  if (slugs.length === 0) {
    candidates.push(path.join(DOCS_ROOT, 'index.mdx'));
  } else {
    candidates.push(
      `${path.join(DOCS_ROOT, ...slugs)}.mdx`,
      path.join(DOCS_ROOT, ...slugs, 'index.mdx'),
    );
  }
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  return null;
}

export function getPageLastModified(slugs: string[] = [], locale?: Locale): Date | undefined {
  const file = resolveMdxPath(slugs, locale);
  if (!file) return undefined;
  try {
    return fs.statSync(file).mtime;
  } catch {
    return undefined;
  }
}

export function getGithubDocPath(slugs: string[] = [], locale?: Locale): string {
  const file = resolveMdxPath(slugs, locale);
  if (!file) return 'website/content/docs/index.mdx';
  const rel = path.relative(DOCS_ROOT, file).split(path.sep).join('/');
  return `website/content/docs/${rel}`;
}

export function getCleanMarkdownForPage(
  page: InferPageType<typeof source>,
  locale?: Locale,
): string {
  const file = resolveMdxPath(page.slugs, locale);
  let raw = '';
  if (file) {
    raw = fs.readFileSync(file, 'utf-8');
    raw = raw.replace(/^---[\s\S]*?---\s*/, '');
    raw = raw.replace(/<RealAppEmbed[\s\S]*?\/>/g, '(Interactive web demo — view in online documentation)');
  }
  const lines = [
    `# ${page.data.title}`,
    '',
    page.data.description ? `> ${page.data.description}` : '',
    '',
    `URL: https://fealdhord.vercel.app${page.url}`,
    '',
    raw.trim(),
  ];
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
