import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <img
            src="/appicon.png"
            alt="折栈 Fealdhord"
            className="size-6 rounded-md"
          />
          <span>折栈 Fealdhord</span>
        </span>
      ),
    },
    links: [
      {
        text: '下载',
        url: '/download',
      },
      {
        text: '文档',
        url: '/docs',
      },
      {
        text: '更新日志',
        url: '/changelog',
      },
      {
        text: 'GitHub',
        url: 'https://github.com/coolerks/Fealdhord',
        external: true,
      },
    ],
  };
}
