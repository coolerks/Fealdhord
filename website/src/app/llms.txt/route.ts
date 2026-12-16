import { source } from '@/lib/source';

export const revalidate = false;

export function GET() {
  const pages = source.getPages();
  const lines: string[] = [
    '# 折栈 Fealdhord',
    '',
    '> 本地优先、跨平台的桌面 RSS 阅读与 AI 知识工作台。订阅和阅读均无需配置 AI，数据全部保存在本地；按需提供双语翻译、精选评分、AI 助手与 MCP 服务端/客户端能力。',
    '',
    '## 核心入口',
    '',
    '- [官网首页](https://fealdhord.vercel.app/)',
    '- [下载页](https://fealdhord.vercel.app/download)',
    '- [更新日志](https://fealdhord.vercel.app/changelog)',
    '- [完整文档合集 (llms-full.txt)](https://fealdhord.vercel.app/llms-full.txt)',
    '- [更新清单 JSON（Alpha）](https://fealdhord.vercel.app/updates/alpha.json)',
    '',
    '## 文档目录（每页均支持 .md 原文路由）',
    '',
  ];

  for (const page of pages) {
    const mdUrl = `https://fealdhord.vercel.app${page.url === '/docs' ? '/docs.md' : `${page.url}.md`}`;
    const desc = page.data.description ? `: ${page.data.description}` : '';
    lines.push(`- [${page.data.title}](${mdUrl})${desc}`);
  }

  return new Response(lines.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
