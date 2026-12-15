import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  BookOpen,
  ExternalLink,
  FileText,
  Layers,
  Moon,
  PanelLeftClose,
  Palette,
  Sparkles,
  Sun,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Kbd } from '@/components/ui/kbd'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { resolveThemeAssetURL, THEME_DETAIL_QUERY_KEY, themesAPI } from '@/lib/themes'
import { desktopPlatform } from '@/lib/environment'
import { availableCodeTheme, useScopedCodeTheme } from '@/features/reader/code-themes'
import { highlightText } from '@/features/reader/highlight-code'
import { readerFontStyle } from '@/features/reader/reader-font'
import { useWorkspace } from '@/stores/workspace'
import { ThemePreviewFrame } from './ThemePreviewFrame'
import { toast } from '@/components/ui/toast-manager'
import '@/features/reader/reader-prose.css'

type PreviewTab = 'pages' | 'components' | 'readme'

export type ThemePreviewDialogProps = {
  themeId: string | null
  initialMode: 'light' | 'dark'
  initialTab?: PreviewTab
  activeLightThemeId: string
  activeDarkThemeId: string
  onClose: () => void
  onApply: (lightId: string, darkId: string) => void
}

const sampleSelectOptions = [
  { value: 'editorial', label: '刊物 · 瑞士印刷社论', keywords: ['editorial', 'print', 'serif'] },
  { value: 'brutalist', label: '新粗野主义 · 波普设计', keywords: ['brutalist', 'pop', 'bold'] },
  { value: 'retro-os', label: '经典桌面 · 复古工作站', keywords: ['retro', 'classic', 'bevel'] },
  { value: 'terminal', label: '终端 · 极客仪表盘', keywords: ['terminal', 'cli', 'mono'] },
  { value: 'neumorphism', label: '新拟态 · 同色浮雕', keywords: ['neumorphism', 'emboss', 'soft'] },
  { value: 'sujian', label: '素笺 · 宣纸花笺', keywords: ['sujian', 'paper', 'ink'] },
]

const previewCode = ':root {\n  --titlebar-bg: var(--sidebar);\n  --card-radius: var(--theme-radius-lg);\n}'
const highlightedPreviewCode = highlightText(previewCode, 'css').html

function PreviewTitlebar({ platform }: { platform: ReturnType<typeof desktopPlatform> }) {
  if (platform === 'mac') return null

  const customTitlebar = platform === 'windows' || platform === 'linux'
  return <div className="application-menu flex items-center px-2 h-9" aria-hidden="true">
    {customTitlebar && (
      <Button id="sidebar-toggle" variant="ghost" size="icon" tabIndex={-1} aria-label="折叠侧栏示例">
        <PanelLeftClose />
      </Button>
    )}
    <div className="flex items-center gap-1" data-slot="menubar">
      {['文件', '编辑', '显示', '文章', 'AI', '窗口', '帮助'].map(item => (
        <span key={item} data-slot="menubar-trigger" className="px-2 py-1 text-xs select-none">{item}</span>
      ))}
    </div>
    {customTitlebar && (
      <div className="window-controls ml-auto">
        <Button variant="ghost" size="icon" tabIndex={-1} aria-label="最小化示例">
          <svg aria-hidden="true" viewBox="0 0 12 12"><path d="M1 6h10" /></svg>
        </Button>
        <Button variant="ghost" size="icon" tabIndex={-1} aria-label="最大化示例">
          <svg aria-hidden="true" viewBox="0 0 12 12"><path d="M1.5 1.5h9v9h-9z" /></svg>
        </Button>
        <Button variant="ghost" size="icon" tabIndex={-1} className="window-close" aria-label="关闭示例">
          <svg aria-hidden="true" viewBox="0 0 12 12"><path d="m1.5 1.5 9 9m0-9-9 9" /></svg>
        </Button>
      </div>
    )}
  </div>
}

function PreviewCodeBlock({ codeTheme, target }: { codeTheme?: string; target: Document }) {
  const theme = useScopedCodeTheme(availableCodeTheme(codeTheme ?? ''), '.reader-html', true, target)
  return <div className="reader-html" data-code-theme={theme}>
    <div className="reader-code-block hljs">
      <div className="reader-code-toolbar"><span className="reader-code-language">css</span></div>
      <pre>{highlightedPreviewCode ? <code dangerouslySetInnerHTML={{ __html: highlightedPreviewCode }} /> : <code>{previewCode}</code>}</pre>
    </div>
  </div>
}

export function ThemePreviewDialog({
  themeId,
  initialMode,
  initialTab = 'pages',
  activeLightThemeId,
  activeDarkThemeId,
  onClose,
  onApply,
}: ThemePreviewDialogProps) {
  const [modeOverride, setModeOverride] = useState<{ id: string | null; value: 'light' | 'dark' } | null>(null)
  const [tabOverride, setTabOverride] = useState<{ id: string | null; value: PreviewTab } | null>(null)
  const [sampleSwitch, setSampleSwitch] = useState(true)
  const [sampleCheck, setSampleCheck] = useState(true)
  const [sampleSelect, setSampleSelect] = useState('editorial')
  const [sampleSlider, setSampleSlider] = useState([65])
  const [sampleToggle, setSampleToggle] = useState('bilingual')
  const platform = desktopPlatform()
  const readerFont = useWorkspace(state => state.preferences?.reader_font_family)

  const detailQuery = useQuery({
    queryKey: [...THEME_DETAIL_QUERY_KEY, themeId],
    queryFn: () => themesAPI.get(themeId!),
    enabled: Boolean(themeId),
    staleTime: 30_000,
  })

  const detail = detailQuery.data
  const summary = detail?.summary
  const manifest = summary?.manifest

  const tab: PreviewTab = tabOverride?.id === themeId ? tabOverride.value : initialTab
  const requestedMode: 'light' | 'dark' = modeOverride?.id === themeId ? modeOverride.value : initialMode
  const mode: 'light' | 'dark' = summary
    ? (requestedMode === 'dark'
      ? (summary.hasDark ? 'dark' : 'light')
      : (summary.hasLight ? 'light' : 'dark'))
    : requestedMode

  const setMode = (value: 'light' | 'dark') => setModeOverride({ id: themeId, value })
  const setTab = (value: PreviewTab) => setTabOverride({ id: themeId, value })

  const previewImageUrl = mode === 'dark'
    ? (summary?.previewImageUrls?.dark || summary?.previewImageUrls?.light || '')
    : (summary?.previewImageUrls?.light || summary?.previewImageUrls?.dark || '')

  const hasIntroTab = Boolean(summary?.hasReadme || previewImageUrl)

  const handleOpenURL = (url: string) => {
    void themesAPI.openURL(url).catch(() => {
      toast.add({ title: '无法打开链接', description: url })
    })
  }

  return (
    <Dialog open={Boolean(themeId)} onOpenChange={open => { if (!open) onClose() }}>
      <Tabs asChild value={tab} onValueChange={value => setTab(value as PreviewTab)} className="gap-0">
        <DialogContent className="max-w-[min(1280px,96vw)] sm:max-w-[min(1280px,96vw)] w-[96vw] h-[90vh] p-0 flex flex-col gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-3.5 border-b border-border flex-none">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base truncate">
                  {manifest?.name ?? '主题预览'}
                </DialogTitle>
                {manifest?.version && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    v{manifest.version}
                  </span>
                )}
                {summary?.builtin && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    内置
                  </span>
                )}
                {summary?.source === 'ai' && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    AI 生成
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-muted-foreground">
                {manifest?.author && <span>作者：{manifest.author}</span>}
                {manifest?.description && <span className="truncate max-w-[420px]">{manifest.description}</span>}
                {manifest?.url && (
                  <SimpleTooltip content={manifest.url}>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                      onClick={() => handleOpenURL(manifest.url!)}
                    >
                      <span>主页链接</span>
                      <ExternalLink className="size-3" />
                    </button>
                  </SimpleTooltip>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {summary && (
                <ChoiceTabs aria-label="预览配色" value={mode} onValueChange={v => { if (v === 'light' || v === 'dark') setMode(v) }}>
                  <TabsTrigger value="light" disabled={!summary.hasLight}>
                    <Sun className="size-3.5" />
                    <span>浅色</span>
                  </TabsTrigger>
                  <TabsTrigger value="dark" disabled={!summary.hasDark}>
                    <Moon className="size-3.5" />
                    <span>深色</span>
                  </TabsTrigger>
                </ChoiceTabs>
              )}

              {summary && manifest && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {summary.hasLight && summary.hasDark && (
                    <Button
                      size="sm"
                      className="tab-row-action"
                      onClick={() => onApply(manifest.id, manifest.id)}
                      disabled={activeLightThemeId === manifest.id && activeDarkThemeId === manifest.id}
                    >
                      同时应用
                    </Button>
                  )}
                  {summary.hasLight && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="tab-row-action"
                      onClick={() => onApply(manifest.id, '')}
                      disabled={activeLightThemeId === manifest.id}
                    >
                      {activeLightThemeId === manifest.id ? '当前浅色' : '设为浅色'}
                    </Button>
                  )}
                  {summary.hasDark && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="tab-row-action"
                      onClick={() => onApply('', manifest.id)}
                      disabled={activeDarkThemeId === manifest.id}
                    >
                      {activeDarkThemeId === manifest.id ? '当前深色' : '设为深色'}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <TabsList aria-label="主题预览">
              <TabsTrigger value="pages">
                <BookOpen className="size-3.5" />
                <span>页面场景</span>
              </TabsTrigger>
              <TabsTrigger value="components">
                <Layers className="size-3.5" />
                <span>组件样式</span>
              </TabsTrigger>
              {hasIntroTab && (
                <TabsTrigger value="readme">
                  <FileText className="size-3.5" />
                  <span>主题介绍</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </DialogHeader>

        <TabsContent value={tab} className="flex-1 min-h-0 overflow-auto rounded-none p-4 bg-muted/30">
          {detailQuery.isLoading ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : detailQuery.isError || !detail || !summary || !manifest ? (
            <Empty className="h-full">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Palette className="size-5" /></EmptyMedia>
                <EmptyTitle>无法加载主题详情</EmptyTitle>
                <EmptyDescription>主题文件可能已被移除或格式损坏。</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ThemePreviewFrame themeID={manifest.id} mode={mode} css={(mode === 'dark' ? detail.darkCss : detail.lightCss) ?? ''} onEscape={onClose}>
              {container => <div
              className="theme-preview-scope min-h-full overflow-hidden"
              data-platform={platform}
              data-preview-theme={manifest.id}
              data-preview-mode={mode}
              style={{
                background: 'var(--background)',
                color: 'var(--foreground)',
                colorScheme: mode,
                fontFamily: 'var(--font-sans)',
              }}
            >
              {tab === 'pages' && (
                <div className="flex flex-col min-h-[680px]">
                  <PreviewTitlebar platform={platform} />

                  {/* 主三栏：侧栏 + 瀑布流/列表工作区 + 阅读器与 AI 对话 */}
                  <div className="flex-1 grid grid-cols-1 lg:grid-cols-[210px_minmax(0,1fr)_minmax(0,1.15fr)] min-h-0">
                    {/* 真实语义侧栏 */}
                    <aside className="glass-sidebar p-3 flex flex-col gap-3">
                      <div className="flex items-center gap-2 px-1">
                        <span className="fold-mark text-xs font-semibold">折</span>
                        <span className="font-semibold text-sm">折栈</span>
                      </div>

                      <div className="nav-item sidebar-search flex items-center justify-between px-2.5">
                        <span className="text-xs">命令面板</span>
                        <span className="flex items-center gap-1">
                          <kbd>Ctrl</kbd>
                          <kbd>K</kbd>
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="nav-item is-current flex items-center px-2.5" aria-current="page">
                          <span className="nav-selected-surface" />
                          <span>全部文章</span>
                          <span className="nav-count">138</span>
                        </div>
                        <div className="nav-item flex items-center px-2.5 opacity-85">
                          <span>未读文章</span>
                          <span className="nav-count">24</span>
                        </div>
                        <div className="nav-item flex items-center px-2.5 opacity-85">
                          <span>收藏与笔记</span>
                          <span className="nav-count">12</span>
                        </div>
                      </div>

                      <div className="nav-section space-y-1 mt-1">
                        <div className="nav-section-heading">
                          <h2>订阅分组</h2>
                        </div>
                        <div className="nav-item flex items-center px-2.5 opacity-85">
                          <span>设计与排版</span>
                          <span className="nav-count">6</span>
                        </div>
                        <div className="nav-item flex items-center px-2.5 opacity-85">
                          <span>工程实践</span>
                          <span className="nav-count">19</span>
                        </div>
                        <div className="nav-item flex items-center px-2.5 opacity-85">
                          <span>独立博客</span>
                          <span className="nav-count">41</span>
                        </div>
                      </div>

                      <div className="mt-auto pt-2 border-t border-border/60 flex items-center justify-between text-xs opacity-80 px-1">
                        <span>AI 助手</span>
                        <span>设置</span>
                      </div>
                    </aside>

                    {/* 中栏：工作区顶栏 + 瀑布流卡片 + 列表行 */}
                    <div className="article-pane border-r border-border flex flex-col min-w-0">
                      <div className="workspace-toolbar">
                        <div className="articles-heading">
                          <h1>全部文章</h1>
                          <span>138 篇</span>
                        </div>
                        <div className="toolbar-actions">
                          <Button size="xs" variant="outline">筛选</Button>
                          <Button size="xs">刷新</Button>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-3 overflow-auto flex-1">
                        {/* 瀑布流卡片展示 */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            {
                              title: '为什么好的阅读界面需要克制的色彩层次与清晰秩序',
                              feed: '排版志',
                              time: '10 分钟前',
                              summary: '对比度、网格线、圆角与留白共同塑造出截然不同的阅读节奏，而不只是更换色板。',
                              unread: true,
                            },
                            {
                              title: '本地优先桌面应用的离线资源与主题包架构设计',
                              feed: '工程手记',
                              time: '2 小时前',
                              summary: '如何在断网环境下稳定托管字体、纹理与双模式样式，并在异常时毫秒级自愈。',
                              unread: true,
                            },
                          ].map((item, index) => (
                            <article key={item.title} data-masonry-color={index % 3} className={`article-item article-card ${item.unread ? '' : 'is-read'}`}>
                              <div className="article-body">
                                <div className="article-meta">
                                  <span className="article-source"><span>{item.feed}</span></span>
                                  <time>{item.time}</time>
                                </div>
                                <div className="article-title">{item.title}</div>
                                <p className="article-summary">{item.summary}</p>
                              </div>
                            </article>
                          ))}
                        </div>

                        {/* 列表行展示（选中态 + 已读态） */}
                        <div className="border-t border-border pt-2">
                          <div className="text-[11px] text-muted-foreground px-2 pb-1.5">列表视图样式</div>
                          <div className="article-item article-row is-selected">
                            <div className="article-body">
                              <div className="article-meta">
                                <span className="article-source"><span>设计周刊</span></span>
                                <time>今天 11:20</time>
                              </div>
                              <div className="article-title">从纸质书刊到数字工作站的界面语言演进</div>
                              <p className="article-summary">选中条目状态与左侧高亮指示条预览。</p>
                            </div>
                          </div>
                          <div className="article-item article-row is-read">
                            <div className="article-body">
                              <div className="article-meta">
                                <span className="article-source"><span>前端札记</span></span>
                                <time>昨天</time>
                              </div>
                              <div className="article-title">已读文章标题与弱化摘要层次</div>
                              <p className="article-summary">已读状态自然退后，让未读资讯保持焦点。</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 右栏：阅读器正文 + 代码块 + AI 聊天 */}
                    <div className="reader-pane flex flex-col min-w-0">
                      <div className="workspace-toolbar reader-toolbar">
                        <div className="text-xs font-medium truncate">阅读模式 · 排版志</div>
                        <div className="toolbar-actions">
                          <Button size="xs" variant="ghost">摘要</Button>
                          <Button size="xs" variant="outline">翻译</Button>
                        </div>
                      </div>

                      <div className="reader-content p-5 space-y-4 overflow-auto flex-1">
                        <article className="reader-prose" style={readerFontStyle(readerFont)}>
                          <div className="reader-byline">
                            <span>排版志</span>
                            <span>约 4 分钟阅读</span>
                          </div>
                          <h1>为什么好的阅读界面需要克制的色彩层次</h1>

                          <div className="p-3 mb-4 border border-border bg-card space-y-1.5" style={{ borderRadius: 'var(--card-radius)' }}>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                              <Sparkles className="size-3.5" />
                              <span>AI 导读摘要</span>
                            </div>
                            <p className="text-xs text-muted-foreground !mb-0 leading-relaxed">
                              真正有辨识度的主题由版式、圆角、边框、阴影、字体与色彩共同定义，让工具栏、卡片与正文形成统一的视觉语言。
                            </p>
                          </div>

                          <p>
                            在桌面阅读器中，背景与文字的对比度决定了可读性，而顶栏、侧栏、卡片与表单则通过一致的形体建立秩序。点击{' '}
                            <a href="#preview-link" onClick={e => e.preventDefault()}>参考链接</a> 或查看行内代码{' '}
                            <code>--titlebar-bg</code> 均可自然融入当前流派。
                          </p>

                          <blockquote>
                            「好的主题不只是换一套颜色，而是为整个阅读空间赋予鲜明的材质与性格。」
                          </blockquote>

                          <PreviewCodeBlock codeTheme={manifest.codeTheme?.[mode]} target={container.ownerDocument} />
                        </article>

                        <Separator />

                        {/* AI 聊天区缩影 */}
                        <div className="space-y-2.5">
                          <div className="text-xs font-medium text-muted-foreground">AI 对话工作区预览</div>
                          <div className="flex justify-end">
                            <div
                              className="px-3 py-1.5 text-xs max-w-[82%]"
                              style={{
                                background: 'var(--primary)',
                                color: 'var(--primary-foreground)',
                                borderRadius: 'var(--theme-radius-lg)',
                              }}
                            >
                              对比一下这套主题的浅色与深色风格特点。
                            </div>
                          </div>
                          <div
                            className="p-3 border border-border bg-card text-xs space-y-1.5"
                            style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--card-shadow)' }}
                          >
                            <div className="text-[11px] text-muted-foreground">用时 1.2 秒 · 已分析当前界面样式</div>
                            <p className="leading-relaxed">
                              顶栏、侧栏、卡片、按钮与阅读器正文保持同一套边框与圆角语言，并确保深浅模式均满足高可读对比度。
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'components' && (
                <div className="p-5 space-y-5 bg-background">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* 按钮与操作 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                      <div className="text-xs font-semibold text-muted-foreground">按钮与切换控件</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm">主要按钮</Button>
                        <Button size="sm" variant="secondary">次要按钮</Button>
                        <Button size="sm" variant="outline">描边按钮</Button>
                        <Button size="sm" variant="ghost">幽灵按钮</Button>
                        <Button size="sm" variant="destructive">危险操作</Button>
                        <Button size="sm" disabled>禁用态</Button>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <ChoiceTabs aria-label="示例翻译显示" value={sampleToggle} onValueChange={setSampleToggle}>
                          <TabsTrigger value="bilingual">双语</TabsTrigger>
                          <TabsTrigger value="translated">译文</TabsTrigger>
                          <TabsTrigger value="original">原文</TabsTrigger>
                        </ChoiceTabs>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <span>快捷键</span>
                          <Kbd>⌘</Kbd>
                          <Kbd>K</Kbd>
                        </div>
                      </div>
                    </div>

                    {/* 表单输入 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                      <div className="text-xs font-semibold text-muted-foreground">输入与选择器（可真实聚焦交互）</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Input defaultValue="搜索订阅或文章…" aria-label="示例输入框" />
                        <SearchableSelect
                          label="示例主题选择"
                          value={sampleSelect}
                          options={sampleSelectOptions}
                          onValueChange={setSampleSelect}
                          placeholder="选择主题示例"
                          alwaysShowSearch
                          portalContainer={container}
                        />
                      </div>
                      <Textarea
                        rows={2}
                        defaultValue="多行文本输入区，可测试聚焦外环（--ring）、边框与选中色。"
                        aria-label="示例多行输入框"
                      />
                    </div>

                    {/* 开关、复选与滑块 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3.5">
                      <div className="text-xs font-semibold text-muted-foreground">布尔选项与滑块</div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs">打开文章时自动生成摘要</span>
                        <Switch checked={sampleSwitch} onCheckedChange={setSampleSwitch} aria-label="示例开关" />
                      </div>
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <Checkbox checked={sampleCheck} onCheckedChange={v => setSampleCheck(v === true)} />
                        <span>列表优先显示译文标题与摘要</span>
                      </label>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>正文字号缩放</span>
                          <span>{sampleSlider[0]}%</span>
                        </div>
                        <Slider value={sampleSlider} onValueChange={setSampleSlider} max={100} step={5} />
                      </div>
                    </div>

                    {/* 浮层、进度与反馈 */}
                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                      <div className="text-xs font-semibold text-muted-foreground">浮层表面、进度与通知提示</div>
                      <div className="p-3 rounded-lg border border-border" style={{ background: 'var(--popover)', color: 'var(--popover-foreground)' }}>
                        <div className="text-xs font-medium">Popover / 下拉浮层表面</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">用于命令面板、模型详情卡片与右键菜单。</div>
                      </div>
                      <div className="space-y-1.5">
                        <Progress value={68} />
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 flex-1" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-border bg-muted/60 text-xs">
                        <span>主题切换成功（Toast 预览）</span>
                        <span className="text-primary font-medium">撤销</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'readme' && (
                <div className="p-5 space-y-5 bg-background">
                  {previewImageUrl && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">
                        {mode === 'dark' ? '深色模式预览图' : '浅色模式预览图'}
                      </div>
                      <div className="rounded-lg overflow-hidden border border-border bg-card">
                        <img
                          src={previewImageUrl}
                          alt={`${manifest.name} 预览图`}
                          className="w-full max-h-[360px] object-contain"
                        />
                      </div>
                    </div>
                  )}

                  {detail.readmeMarkdown ? (
                    <div className="prose prose-sm max-w-none space-y-3 text-sm leading-relaxed">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          img: ({ src, alt }) => {
                            if (!src) return null
                            if (/^(https?:|\/\/|data:)/i.test(src)) return null
                            const localSrc = resolveThemeAssetURL(manifest.id, src, summary.revision)
                            if (!localSrc) return null
                            return (
                              <img
                                src={localSrc}
                                alt={alt ?? ''}
                                className="rounded-lg border border-border max-h-[320px] object-contain my-2"
                              />
                            )
                          },
                          a: ({ href, children }) => (
                            <button
                              type="button"
                              className="text-primary underline underline-offset-2"
                              onClick={() => { if (href) handleOpenURL(href) }}
                            >
                              {children}
                            </button>
                          ),
                          h1: ({ children }) => <h1 className="text-lg font-semibold mt-2 mb-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-base font-semibold mt-4 mb-2">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-semibold mt-3 mb-1.5">{children}</h3>,
                          code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-muted text-xs">{children}</code>,
                          blockquote: ({ children }) => (
                            <blockquote className="pl-3 border-l-2 border-primary/50 text-muted-foreground italic">{children}</blockquote>
                          ),
                        }}
                      >
                        {detail.readmeMarkdown}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">此主题未提供 README 说明文档。</div>
                  )}
                </div>
              )}
            </div>}
            </ThemePreviewFrame>
          )}
        </TabsContent>
        </DialogContent>
      </Tabs>
    </Dialog>
  )
}
