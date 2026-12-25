'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import { RisoFaqArt } from '@/components/RisoIllustrations';

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: '折栈要付费吗？源码完全公开吗？',
    a: '桌面应用完全开源免费，无订阅费、无会员墙。如果开启可选的 AI 能力，直接使用你自己的模型 API 或本地 Ollama，折栈不经手这部分费用。',
  },
  {
    q: '不配置 AI 能正常使用吗？',
    a: '完全可以。订阅管理、全文抓取、免费双语对照翻译、划词高亮批注、18 套内置主题与 Today 规则精选都不依赖 AI，装好就能安静阅读。',
  },
  {
    q: '我的文章、批注和订阅会上传到云端吗？',
    a: '不会。所有文章、阅读进度、高亮批注和凭据都保存在你自己的电脑本地，无需注册账号；如需换机，可用 .fhbak 端到端加密备份本地导出或同步到你自己的 S3 存储桶。',
  },
  {
    q: '如何从 Follow、Inoreader 或 NetNewsWire 迁移？',
    a: '在原阅读器导出 OPML 文件，直接在折栈中一键导入即可保留分类和订阅源；随时也能再次完整导出，不锁定你的数据。',
  },
  {
    q: '怎么让 Claude 或 Cursor 检索我收藏的文章？',
    a: '在「设置 → AI 与扩展 → MCP」中开启内置 MCP 服务端，并按分类或单个订阅源签发只读令牌，外部 Agent 即可安全检索你的本地文章与批注。',
  },
  {
    q: 'macOS / Windows 首次打开提示安全拦截怎么办？',
    a: '由于开源预览版暂未购买商业代码签名证书，首次运行可能会触发系统提示。文档的「安装指南」里有 1 分钟解决步骤，所有安装包均附带 SHA-256 校验值。',
  },
];

export function HomeFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto w-full max-w-[1240px] border-t border-[var(--riso-line)] px-5 py-24 sm:px-8 sm:py-28">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--riso-blue)] uppercase">
            <span className="size-2 rounded-full bg-[var(--riso-green)] ring-1 ring-[var(--riso-ink)]" />
            <span>05 · FAQ</span>
          </div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.035em] text-[var(--riso-ink)] sm:text-4xl">
            常见问题
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--riso-muted)]">
            关于开源许可、本地隐私、阅读器迁移与系统安装的最常见疑问。
          </p>
          <div className="mt-6">
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--riso-blue)] transition hover:opacity-80"
            >
              <span>阅读完整产品文档</span>
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-8 hidden lg:block">
            <RisoFaqArt className="h-[158px] w-[226px]" />
          </div>
        </div>

        <div className="riso-card divide-y divide-[var(--riso-line)] overflow-hidden rounded-[22px] lg:col-span-8">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openIndex === idx;
            return (
              <div key={item.q} className="px-6">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left transition hover:opacity-80"
                >
                  <span className="text-[15px] font-bold tracking-tight text-[var(--riso-ink)]">
                    {item.q}
                  </span>
                  <span
                    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md border transition ${
                      open
                        ? 'border-[var(--riso-ink)] bg-[var(--riso-yellow)] text-[#131722]'
                        : 'border-[var(--riso-line-strong)] bg-[var(--riso-paper)] text-[var(--riso-muted)]'
                    }`}
                  >
                    {open ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
                  </span>
                </button>
                {open && (
                  <div className="pb-5 pr-10 text-sm leading-relaxed text-[var(--riso-muted)]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
