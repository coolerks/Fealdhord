import { source } from '@/lib/source';
import { getCleanMarkdownForPage } from '@/lib/llm-text';
import { resolveLocale } from '@/lib/i18n';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await context.params;
  const url = new URL(req.url);
  const locale = resolveLocale(url.searchParams.get('lang') ?? undefined);
  const page = source.getPage(slug, locale);
  if (!page) {
    return new Response('Not Found', { status: 404 });
  }
  return new Response(getCleanMarkdownForPage(page, locale), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
