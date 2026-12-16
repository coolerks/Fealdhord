import { source } from '@/lib/source';
import { getCleanMarkdownForPage } from '@/lib/llm-text';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await context.params;
  const page = source.getPage(slug);
  if (!page) {
    return new Response('Not Found', { status: 404 });
  }
  return new Response(getCleanMarkdownForPage(page), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
