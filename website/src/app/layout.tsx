import './global.css';
import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: {
    default: '折栈 Fealdhord — 本地优先的 AI 驱动 RSS 阅读工作台',
    template: '%s | 折栈 Fealdhord',
  },
  description:
    '本地优先、跨平台的现代 RSS 阅读与 AI 知识工作台。集成 Today 每日阅读台、18 套内置主题、多引擎双语翻译、离线生成式 UI 与 MCP 扩展。',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
