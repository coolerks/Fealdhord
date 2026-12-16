import type { Metadata } from 'next';
import releasesData from '@/data/releases.json';
import { DownloadCenter, type ReleasesPayload } from '@/components/DownloadCenter';

export const metadata: Metadata = {
  title: '下载',
  description: '按正式、Beta、Alpha 渠道下载折栈 Fealdhord 全平台安装包，附带 SHA-256 校验和与更新清单。',
};

export default function DownloadPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">下载折栈 Fealdhord</h1>
        <p className="mt-2 text-sm text-fd-muted-foreground">
          支持 macOS、Windows 与 Linux 多格式分发。版本元数据由 Vercel 静态清单托管，安装包直链 GitHub Releases。
        </p>
      </div>

      <DownloadCenter data={releasesData as ReleasesPayload} />
    </main>
  );
}
