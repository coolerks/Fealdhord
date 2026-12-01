import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  BookOpen,
  ExternalLink,
  FileText,
  Layers,
  Moon,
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
import { SegmentedControl } from '@/components/ui/segmented-control'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { buildScopedPreviewCSS, resolveThemeAssetURL, themesAPI } from '@/lib/themes'
import { toast } from '@/components/ui/toast-manager'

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
  { value: 'paper', label: '纸墨 · 暖纸阅读', keywords: ['paper', 'warm'] },
  { value: 'sage', label: '青岚 · 护眼灰绿', keywords: ['sage', 'green'] },
  { value: 'nord', label: '霜蓝 · 极地冷灰', keywords: ['nord', 'blue'] },
  { value: 'midnight', label: '星夜 · 深邃靛蓝', keywords: ['midnight', 'dark'] },
]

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
  const [sampleSelect, setSampleSelect] = useState('paper')
  const [sampleSlider, setSampleSlider] = useState([65])
  const [sampleToggle, setSampleToggle] = useState('bilingual')

  const detailQuery = useQuery({
    queryKey: ['themes', 'detail', themeId],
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

  const scopeSelector = useMemo(
    () => (themeId ? `.theme-preview-scope[data-preview-theme="${themeId}"][data-preview-mode="${mode}"]` : ''),
    [themeId, mode],
  )

  const scopedCSS = useMemo(() => {
    if (!detail || !scopeSelector) return ''
    const raw = mode === 'dark' ? (detail.darkCss ?? '') : (detail.lightCss ?? '')
    return buildScopedPreviewCSS(raw, scopeSelector)
  }, [detail, mode, scopeSelector])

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
      <DialogContent className="max-w-[960px] w-[92vw] h-[84vh] p-0 flex flex-col gap-0 overflow-hidden">
        {scopedCSS && <style>{scopedCSS}</style>}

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
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                    onClick={() => handleOpenURL(manifest.url!)}
                    title={manifest.url}
                  >
                    <span>主页链接</span>
                    <ExternalLink className="size-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {summary && (
                <SegmentedControl value={mode} onValueChange={v => { if (v === 'light' || v === 'dark') setMode(v) }}>
                  <ToggleGroupItem value="light" disabled={!summary.hasLight}>
                    <Sun className="size-3.5" />
                    <span>浅色</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem value="dark" disabled={!summary.hasDark}>
                    <Moon className="size-3.5" />
                    <span>深色</span>
                  </ToggleGroupItem>
                </SegmentedControl>
              )}

              {summary && manifest && (
                <div className="flex items-center gap-1.5">
                  {summary.hasLight && summary.hasDark && (
                    <Button
                      size="sm"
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
            <SegmentedControl value={tab} onValueChange={v => { if (v) setTab(v as PreviewTab) }}>
              <ToggleGroupItem value="pages">
                <BookOpen className="size-3.5" />
                <span>页面场景</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="components">
                <Layers className="size-3.5" />
                <span>组件样式</span>
              </ToggleGroupItem>
              {hasIntroTab && (
                <ToggleGroupItem value="readme">
                  <FileText className="size-3.5" />
                  <span>主题介绍</span>
                </ToggleGroupItem>
              )}
            </SegmentedControl>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-auto p-4 bg-muted/30">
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
            <div
              className={`theme-preview-scope ${mode === 'dark' ? 'dark' : ''} rounded-xl border border-border overflow-hidden shadow-sm`}
              data-preview-theme={manifest.id}
              data-preview-mode={mode}
              style={{
                background: 'var(--background)',
                color: 'var(--foreground)',
                colorScheme: mode,
              }}
            >
              {tab === 'pages' && (
                <div className="grid grid-cols-1 md:grid-cols-[185px_230px_minmax(0,1fr)] min-h-[500px]">
                  {/* 迷你侧栏 */}
                  <aside
                    className="p-3 border-r flex flex-col gap-3"
                    style={{
                      background: 'var(--sidebar)',
                      color: 'var(--sidebar-foreground)',
                      borderColor: 'var(--sidebar-border)',
                    }}
                  >
                    <div className="flex items-center gap-2 px-1.5 py-1">
                      <span
                        className="size-6 rounded-md grid place-items-center text-xs font-semibold"
                        style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
                      >
                        折
                      </span>
                      <span className="font-semibold text-sm">折栈</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div
                        className="px-2.5 py-1.5 rounded-md font-medium flex items-center justify-between"
                        style={{ background: 'var(--sidebar-accent)', color: 'var(--sidebar-accent-foreground)' }}
                      >
                        <span>全部文章</span>
                        <span className="opacity-70">42</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-md flex items-center justify-between opacity-80">
                        <span>未读文章</span>
                        <span className="opacity-70">12</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-md flex items-center justify-between opacity-80">
                        <span>收藏文章</span>
                        <span className="opacity-70">8</span>
                      </div>
                    </div>
                    <Separator />
                    <div className="space-y-1 text-xs">
                      <div className="px-2 text-[11px] opacity-60">订阅分类</div>
                      <div className="px-2.5 py-1.5 rounded-md flex items-center justify-between opacity-85">
                        <span>设计与排版</span>
                        <span className="opacity-60">6</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-md flex items-center justify-between opacity-85">
                        <span>工程实践</span>
                        <span className="opacity-60">19</span>
                      </div>
                    </div>
                  </aside>

                  {/* 迷你文章列表 */}
                  <div className="border-r border-border p-3 space-y-2.5 bg-background">
                    <div className="text-xs font-medium text-muted-foreground px-1">全部文章</div>
                    {[
                      { title: '为什么好的阅读界面需要克制的色彩层次', feed: '排版志', time: '10 分钟前', unread: true, active: true },
                      { title: '本地优先桌面应用的离线资源设计', feed: '工程手记', time: '2 小时前', unread: true, active: false },
                      { title: '从纸质书到数字阅读器的视觉过渡', feed: '设计周刊', time: '昨天', unread: false, active: false },
                    ].map(item => (
                      <div
                        key={item.title}
                        className="p-2.5 rounded-lg border transition-colors"
                        style={{
                          background: item.active ? 'var(--accent)' : 'var(--card)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className="size-2 rounded-full mt-1.5 flex-none"
                            style={{ background: item.unread ? 'var(--unread-indicator)' : 'transparent' }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium leading-snug line-clamp-2">{item.title}</div>
                            <div className="text-[11px] text-muted-foreground mt-1">
                              {item.feed} · {item.time}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 迷你阅读器与 AI 对话 */}
                  <div className="p-5 space-y-4" style={{ background: 'var(--reader-background, var(--background))' }}>
                    <article className="reader-html space-y-3">
                      <h2 className="text-lg font-semibold leading-snug">
                        为什么好的阅读界面需要克制的色彩层次
                      </h2>
                      <div className="text-xs text-muted-foreground">排版志 · 约 4 分钟阅读</div>

                      <div className="p-3 rounded-lg border border-border bg-card space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                          <Sparkles className="size-3.5" />
                          <span>AI 导读摘要</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          合理的明度梯度与低饱和底色能显著降低长时间阅读的眼部疲劳，同时让链接、强调色与代码块自然突出。
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed">
                        在桌面阅读器中，背景与正文文字的对比度决定了可读性，而边框、卡片与侧栏则通过细微的色差建立空间秩序。点击{' '}
                        <span className="text-primary underline underline-offset-2">参考链接</span> 或查看行内代码{' '}
                        <code className="px-1.5 py-0.5 rounded bg-muted text-xs">--reader-background</code> 均可保持自然协调。
                      </p>

                      <blockquote className="pl-3 border-l-2 border-primary/50 text-xs text-muted-foreground italic">
                        「好的主题退居文字之后，只在需要引导注意力时悄然发声。」
                      </blockquote>
                    </article>

                    <Separator />

                    {/* 迷你 AI 对话缩影 */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-medium text-muted-foreground">AI 对话预览</div>
                      <div className="flex justify-end">
                        <div
                          className="px-3 py-1.5 rounded-xl text-xs max-w-[80%]"
                          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
                        >
                          帮我总结一下这篇文章的核心观点。
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-border bg-card text-xs space-y-1.5">
                        <div className="text-[11px] text-muted-foreground">用时 1.4 秒 · 已读取文章正文</div>
                        <p className="leading-relaxed">
                          核心观点有三：减少高饱和噪点、保持正文 7:1 以上舒适对比度、以及让组件边框随明暗环境自然收敛。
                        </p>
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
                        <ToggleGroup type="single" value={sampleToggle} onValueChange={v => { if (v) setSampleToggle(v) }}>
                          <ToggleGroupItem value="bilingual">双语</ToggleGroupItem>
                          <ToggleGroupItem value="translated">译文</ToggleGroupItem>
                          <ToggleGroupItem value="original">原文</ToggleGroupItem>
                        </ToggleGroup>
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
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
