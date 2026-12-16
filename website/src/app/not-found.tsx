import Link from 'next/link';
import { BookOpen, Download, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm font-semibold text-fd-primary">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">找不到这个页面</h1>
      <p className="mt-2 text-sm text-fd-muted-foreground">
        该文档路径可能已调整或被归档。你可以按 <kbd className="rounded border border-fd-border px-1.5 py-0.5 font-mono text-xs">⌘/Ctrl + K</kbd> 全站搜索中文文档，或直接前往下方入口。
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
        >
          <Home className="size-4" />
          返回首页
        </Link>
        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 rounded-xl border border-fd-border bg-fd-card px-4 py-2 text-sm font-medium hover:bg-fd-muted"
        >
          <BookOpen className="size-4" />
          浏览文档
        </Link>
        <Link
          href="/download"
          className="inline-flex items-center gap-1.5 rounded-xl border border-fd-border bg-fd-card px-4 py-2 text-sm font-medium hover:bg-fd-muted"
        >
          <Download className="size-4" />
          前往下载
        </Link>
      </div>

      <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-fd-muted-foreground">
        <Search className="size-3.5" />
        需要排查问题？查看 <Link href="/docs/troubleshooting" className="text-fd-primary underline">故障排查与 FAQ</Link>
      </p>
    </main>
  );
}
