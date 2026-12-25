import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { HeroDownloadActions } from '@/components/HeroDownloadActions';
import { RisoNightLampArt } from '@/components/RisoIllustrations';

export function HomeFooter({ version }: { version: string }) {
  return (
    <div className="border-t border-[rgba(237,241,247,0.12)] bg-[#101624] text-[#edf1f7]">
      {/* 深夜窗台阅读灯收尾 CTA */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <RisoNightLampArt className="mb-6 h-[116px] w-[198px]" />
          <h2 className="max-w-3xl text-balance text-3xl font-extrabold tracking-[-0.035em] text-white sm:text-5xl sm:leading-[1.12]">
            把注意力，还给真正值得读的内容。
          </h2>
          <p className="mt-4 max-w-xl text-balance text-sm leading-relaxed text-[#9aa4b8] sm:text-base">
            安装包约 20MB，开源免费、无账号绑定。装好就能开始安静阅读，需要时再开启 AI 与 MCP 扩展。
          </p>
          <div className="mt-8">
            <HeroDownloadActions tone="night" />
          </div>
        </div>
      </section>

      {/* 结构化页脚 */}
      <footer className="border-t border-white/10">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/appicon.png"
                alt="折栈 Fealdhord"
                className="size-7 rounded-lg ring-1 ring-white/15"
              />
              <span className="text-[15px] font-bold tracking-tight text-white">
                折栈 Fealdhord
              </span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#8d98b0]">
              安静、轻快的本地优先桌面阅读工作台。文章与批注留在你的电脑里，按需接入 AI 与外部 Agent。
            </p>
            <div className="mt-4 flex items-center gap-2 font-mono text-[11px] text-[#8d98b0]">
              <span className="rounded border border-white/15 px-2 py-0.5">OPEN SOURCE</span>
              <span className="rounded border border-white/15 px-2 py-0.5">v{version}</span>
            </div>
          </div>

          <div className="lg:col-span-2 lg:col-start-6">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#75829c] uppercase">
              产品
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#c3ccde]">
              <li>
                <Link href="/download" className="transition hover:text-white">
                  全平台下载
                </Link>
              </li>
              <li>
                <Link href="/#workflow" className="transition hover:text-white">
                  核心工作流
                </Link>
              </li>
              <li>
                <Link href="/#themes" className="transition hover:text-white">
                  18 套主题样册
                </Link>
              </li>
              <li>
                <Link href="/changelog" className="transition hover:text-white">
                  更新日志
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#75829c] uppercase">
              文档与指南
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#c3ccde]">
              <li>
                <Link href="/docs" className="transition hover:text-white">
                  快速开始
                </Link>
              </li>
              <li>
                <Link href="/docs/getting-started/install" className="transition hover:text-white">
                  安装与系统说明
                </Link>
              </li>
              <li>
                <Link href="/docs/getting-started/migrate" className="transition hover:text-white">
                  从其他阅读器迁移
                </Link>
              </li>
              <li>
                <Link href="/docs/extensions/mcp-server" className="transition hover:text-white">
                  MCP 服务端接入
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#75829c] uppercase">
              开源与社区
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#c3ccde]">
              <li>
                <a
                  href="https://github.com/coolerks/Fealdhord"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-white"
                >
                  GitHub 仓库
                  <ExternalLink className="size-3 opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/coolerks/Fealdhord/releases"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-white"
                >
                  Releases 发布页
                  <ExternalLink className="size-3 opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/coolerks/Fealdhord/issues"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-white"
                >
                  反馈问题
                  <ExternalLink className="size-3 opacity-60" />
                </a>
              </li>
              <li>
                <Link href="/docs/privacy-data" className="transition hover:text-white">
                  隐私与本地数据
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-6 font-mono text-[11px] text-[#6d7991] sm:px-8">
            <p>© {new Date().getFullYear()} FEALDHORD · LOCAL-FIRST READER</p>
            <p>MACOS · WINDOWS · LINUX</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
