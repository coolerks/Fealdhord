import './global.css';
import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider';
import { Analytics } from '@vercel/analytics/react';
import type { ReactNode } from 'react';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fealdhord.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '折栈 Fealdhord — 安静高效的本地优先桌面阅读工作台',
    template: '%s | 折栈 Fealdhord',
  },
  description:
    '订阅和阅读都无需配置 AI。文章与批注全部保存在本地，按需提供 18 套美学主题、双语对照翻译、精选筛选、AI 助手与 MCP 扩展。',
  alternates: {
    canonical: './',
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: '折栈 Fealdhord',
    title: '折栈 Fealdhord — 安静高效的本地优先桌面阅读工作台',
    description:
      '订阅和阅读都无需配置 AI。文章与批注全部保存在本地，支持 macOS / Windows / Linux。',
    images: [{ url: '/api/og', width: 1200, height: 630, alt: '折栈 Fealdhord' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '折栈 Fealdhord',
    description: '本地优先、跨平台的桌面阅读工作台。订阅和阅读都无需配置 AI。',
    images: ['/api/og'],
  },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
        <Analytics />
      </body>
    </html>
  );
}
