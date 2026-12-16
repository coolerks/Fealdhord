import { source } from '@/lib/source';
import { getCleanMarkdownForPage } from '@/lib/llm-text';

export const revalidate = false;

export function GET() {
  const pages = source.getPages();
  const sections = pages.map((page) => getCleanMarkdownForPage(page));
  const body = `# 折栈 Fealdhord 完整文档\n\n${sections.join('\n---\n\n')}`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
