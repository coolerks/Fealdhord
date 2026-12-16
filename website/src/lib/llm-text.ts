import fs from 'node:fs';
import path from 'node:path';
import type { InferPageType } from 'fumadocs-core/source';
import { source } from './source';

const DOCS_ROOT = path.resolve(process.cwd(), 'content', 'docs');

export function resolveMdxPath(slugs: string[] = []): string | null {
  const candidates =
    slugs.length === 0
      ? [path.join(DOCS_ROOT, 'index.mdx')]
      : [
          path.join(DOCS_ROOT, ...slugs) + '.mdx',
          path.join(DOCS_ROOT, ...slugs, 'index.mdx'),
        ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  return null;
}

export function getPageLastModified(slugs: string[] = []): Date | undefined {
  const file = resolveMdxPath(slugs);
  if (!file) return undefined;
  try {
    return fs.statSync(file).mtime;
  } catch {
    return undefined;
  }
}

export function getGithubDocPath(slugs: string[] = []): string {
  const file = resolveMdxPath(slugs);
  if (!file) return 'website/content/docs/index.mdx';
  const rel = path.relative(DOCS_ROOT, file).split(path.sep).join('/');
  return `website/content/docs/${rel}`;
}

export function getCleanMarkdownForPage(page: InferPageType<typeof source>): string {
  const file = resolveMdxPath(page.slugs);
  let raw = '';
  if (file) {
    raw = fs.readFileSync(file, 'utf-8');
    // 去掉 frontmatter
    raw = raw.replace(/^---[\s\S]*?---\s*/, '');
    // 去掉交互式 JSX 演示标签
    raw = raw.replace(/<RealAppEmbed[\s\S]*?\/>/g, '（此处为网页端交互演示，详见在线文档）');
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
