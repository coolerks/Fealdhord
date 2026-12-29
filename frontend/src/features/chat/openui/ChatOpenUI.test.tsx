import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { rssAPI } from '@/lib/rss-api'
import { useWorkspace } from '@/stores/workspace'
import { preferencesFixture } from '@/test/fixtures'
import { ChatMarkdown } from '../ChatMarkdown'
import { formatOpenUIAssistantMessage } from './actions'
import type { OpenUIActionPayload } from './actions'
import { ChatOpenUI } from './ChatOpenUI'

function renderOpenUI(code: string, onAction?: (event: OpenUIActionPayload) => void, submitDisabled?: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <ChatOpenUI code={code} streaming={false} onAction={onAction} submitDisabled={submitDisabled} />
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

describe('ChatOpenUI & generative UI integration', () => {
  it('renders openui fenced block inside ChatMarkdown even when setting is disabled for new turns', async () => {
    useWorkspace.setState({ preferences: preferencesFixture({ chat_generative_ui_enabled: false }) })
    const onAction = vi.fn()
    const md = [
      '以下是整理结果：',
      '',
      '```openui',
      'root = Stack([m, a])',
      'm = MetricCard("本周阅读", 24, "篇", "+15%", "positive")',
      'a = ArticleCard("深入理解 OpenUI Lang", "art-42", "折栈周刊", "2026-12-10", "结构化生成式界面详解", 92)',
      '```',
    ].join('\n')

    render(
      <TooltipProvider>
        <ChatMarkdown text={md} streaming={false} onOpenUIAction={onAction} />
      </TooltipProvider>,
    )

    expect(await screen.findByText('本周阅读')).toBeInTheDocument()
    expect(screen.getByText('24')).toBeInTheDocument()
    const articleTitle = screen.getByText('深入理解 OpenUI Lang')
    await userEvent.click(articleTitle)

    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'OpenArticle',
        params: expect.objectContaining({ articleId: 'art-42' }),
      }),
    )
  })

  it('submits interactive Form with field values via onAction', async () => {
    const onAction = vi.fn<(event: OpenUIActionPayload) => void>()
    const code = [
      'root = Stack([f])',
      'f = Form("digest_form", [topicField, modeField], "定制简报", undefined, "sliders-horizontal", "确认生成", "请按以下条件生成简报")',
      'topicField = FormField("关键词", TextInput("keyword", "输入主题"))',
      'modeField = FormField("风格", SegmentedField("style", [{value: "brief", label: "精简要点"}, {value: "deep", label: "深度解读"}]))',
    ].join('\n')

    render(
      <TooltipProvider>
        <ChatOpenUI code={code} streaming={false} onAction={onAction} />
      </TooltipProvider>,
    )

    const input = await screen.findByPlaceholderText('输入主题')
    await userEvent.type(input, 'AI 工程')
    await userEvent.click(screen.getByRole('tab', { name: '深度解读' }))
    await userEvent.click(screen.getByRole('button', { name: '确认生成' }))

    await waitFor(() => {
      expect(onAction).toHaveBeenCalled()
    })
    const payload = onAction.mock.calls[0][0]
    const formatted = formatOpenUIAssistantMessage(payload)
    expect(formatted).toContain('请按以下条件生成简报')
    expect(formatted).toContain('AI 工程')
    expect(formatted).toContain('deep')
  })

  it.each([
    'FormField("主题", TextInput("topic"), undefined, true)',
    'FormField("主题", TextInput("topic", undefined, "text", undefined, true))',
  ])('拒绝提交空的必填文本字段 %s', async field => {
    const onAction = vi.fn()
    renderOpenUI(`root = Stack([Form("f", [${field}])])`, onAction)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '提交' }))
    expect(screen.getByRole('textbox', { name: '主题' })).toHaveAttribute('aria-invalid', 'true')
    expect(onAction).not.toHaveBeenCalled()
  })

  it('重置本地字段和响应式变量，回发当前表单值', async () => {
    const onAction = vi.fn<(event: OpenUIActionPayload) => void>()
    renderOpenUI([
      'root = Stack([Form("f", [field, note], undefined, undefined, undefined, "确认", undefined, "重置"), Badge($topic), change])',
      '$topic = "初始"',
      'field = TextInput("topic", "主题", "text", $topic)',
      'note = TextInput("note", "备注", "text", "默认备注")',
      'change = Button("切换主题", @Set($topic, "变更"))',
    ].join('\n'), onAction)
    const user = userEvent.setup()
    const topic = screen.getByRole('textbox', { name: '主题' })
    const note = screen.getByRole('textbox', { name: '备注' })
    expect(topic).toHaveValue('初始')
    await user.clear(topic)
    await user.type(topic, '手填')
    expect(screen.getByText('手填')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '切换主题' }))
    expect(topic).toHaveValue('变更')
    await user.clear(note)
    await user.click(screen.getByRole('button', { name: '确认' }))
    expect(formatOpenUIAssistantMessage(onAction.mock.calls[0][0])).toContain('topic: 变更')
    expect(formatOpenUIAssistantMessage(onAction.mock.calls[0][0])).toContain('note: （空）')
    await user.click(screen.getByRole('button', { name: '重置' }))
    expect(topic).toHaveValue('初始')
    expect(note).toHaveValue('默认备注')
  })

  it.each([false, true])('无法回发时仍可修改和重置本地字段（会话限制 %s）', async submitDisabled => {
    const onAction = vi.fn()
    renderOpenUI(
      'root = Stack([Form("f", [TextInput("topic", "主题")], undefined, undefined, undefined, "提交", undefined, "重置"), Button("继续")])',
      submitDisabled ? onAction : undefined, submitDisabled,
    )
    const field = screen.getByRole('textbox', { name: '主题' })
    const user = userEvent.setup()
    await user.type(field, '本地修改')
    expect(screen.getByRole('button', { name: '提交' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '继续' })).toBeDisabled()
    expect(screen.queryByText('已提交')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重置' }))
    expect(field).toHaveValue('')
    expect(onAction).not.toHaveBeenCalled()
  })

  it('通过方向键选择标签页和单选项', async () => {
    renderOpenUI([
      'root = Stack([Tabs([TabItem("a", "甲", [Badge("甲页")]), TabItem("b", "乙", [Badge("乙页")])]), RadioGroup("方向", [{value: "n", label: "北"}, {value: "s", label: "南"}], "n")])',
    ].join('\n'))
    const user = userEvent.setup()
    screen.getByRole('tab', { name: '甲' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: '乙' })).toHaveFocus()
    expect(screen.getByRole('tabpanel', { name: '乙' })).toHaveTextContent('乙页')
    screen.getByRole('radio', { name: '北' }).focus()
    await user.keyboard('{ArrowDown>}')
    await waitFor(() => expect(screen.getByRole('radio', { name: '南' })).toBeChecked())
    await user.keyboard('{/ArrowDown}')
  })

  it('使用聊天链接呈现生成式 Markdown 图片', () => {
    renderOpenUI('root = Stack([MarkdownText("![图](https://example.invalid/generated.png)")])')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '图' })).toHaveAttribute('href', 'https://example.invalid/generated.png')
  })

  it('使用模型提供的图表键而不创建动态样式表', () => {
    const { container } = renderOpenUI('root = Stack([BarChart([{x: "周一", "阅读 次数": 2}], "x", [{key: "阅读 次数"}], "阅读量")])')
    expect(screen.getByText('阅读量')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="chart"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="chart"] style')).toBeNull()
  })

  it('toggles between rendered UI and raw OpenUI source view', async () => {
    const code = 'root = Stack([Badge("已就绪", "success")])'
    render(
      <TooltipProvider>
        <ChatOpenUI code={code} streaming={false} />
      </TooltipProvider>,
    )

    expect(await screen.findByText('已就绪')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '查看 OpenUI 源码' }))
    expect(screen.getByText(code)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '切换到交互界面' }))
    expect(screen.getByText('已就绪')).toBeInTheDocument()
  })

  it('shows graceful fallback banner on invalid OpenUI syntax when streaming ends', async () => {
    const code = 'root = UnknownComponent("broken")'
    render(
      <TooltipProvider>
        <ChatOpenUI code={code} streaming={false} />
      </TooltipProvider>,
    )

    expect(await screen.findByText(/部分生成式 UI 语法无法解析/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '查看源码' }))
    expect(screen.getByText(code)).toBeInTheDocument()
  })

  it('shows graceful fallback banner when model outputs curly-brace block without root', async () => {
    const code = 'Stack(gap="lg") {\n  Text("今日更新")\n}'
    render(
      <TooltipProvider>
        <ChatOpenUI code={code} streaming={false} />
      </TooltipProvider>,
    )

    expect(await screen.findByText(/部分生成式 UI 语法无法解析/)).toBeInTheDocument()
  })

  it('renders FeedSubscribeList with site favicons, subscribed state, and trailing + button triggering AddFeed', async () => {
    useWorkspace.setState({ preferences: preferencesFixture({ remote_images: 'always' }) })
    const listSpy = vi.spyOn(rssAPI, 'list').mockResolvedValue({
      items: [
        {
          id: 'feed-1',
          title: 'Interconnects AI',
          url: 'https://www.interconnects.ai/feed/',
          archived: false,
        } as never,
      ],
      categories: [],
    })
    const iconSpy = vi.spyOn(rssAPI, 'previewIcon').mockResolvedValue('data:image/png;base64,ZmF2aWNvbg==')

    try {
      const onAction = vi.fn<(event: OpenUIActionPayload) => void>()
      const code = [
        'root = Stack([feeds])',
        'feeds = FeedSubscribeList("推荐订阅源", [f1, f2], "按信噪比排序", "rss", "list")',
        'f1 = FeedSubscribeCard("Simon Willison", "https://simonwillison.net/atom/everything/", "AI 落地实践与工具链", "科技", "1~3 篇/天", "P0", "sparkles")',
        'f2 = FeedSubscribeCard("Interconnects AI", "https://interconnects.ai/feed", "LLM 深度长文", "AI", "约 1 篇/周", "P0")',
      ].join('\n')

      const { container } = renderOpenUI(code, onAction)

      expect(await screen.findByText('Simon Willison')).toBeInTheDocument()
      expect(await screen.findByText('已订阅')).toBeInTheDocument()
      await waitFor(() => {
        expect(container.querySelector('img[src="data:image/png;base64,ZmF2aWNvbg=="]')).toBeInTheDocument()
      })

      const addButton = screen.getByRole('button', { name: '添加订阅 Simon Willison' })
      await userEvent.click(addButton)

      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'AddFeed',
          params: expect.objectContaining({
            url: 'https://simonwillison.net/atom/everything/',
            title: 'Simon Willison',
            category: '科技',
          }),
        }),
      )
    } finally {
      listSpy.mockRestore()
      iconSpy.mockRestore()
    }
  })

  it('支持独立域名 well-known 技能安装，非法来源及明确不可安装的技能只展示浏览状态', async () => {
    const onAction = vi.fn()
    renderOpenUI(`root = SkillMarketList("技能", [a, b, c])
a = SkillMarketCard("lark-event", "open.feishu.cn", "lark-event")
b = SkillMarketCard("bad-host", "localhost", "bad-host")
c = SkillMarketCard("preview", "owner/repo", "preview", 10, "sample", "https://example.com", "https://example.com", false, false)`, onAction)
    expect(await screen.findAllByText('仅支持外部浏览')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: '安装' })).toHaveLength(1)
    expect(onAction).not.toHaveBeenCalled()
  })

  it('renders MCPMarketList and SkillMarketList and triggers InstallMCP / InstallSkill actions', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    const code = `root = Stack([mcps, skills], "vertical", "md")
mcps = MCPMarketList("推荐 MCP", [m1], "社区精选", "list")
m1 = MCPMarketCard("Context7", "context7", "featured", "Up-to-date docs", "upstash", 67000, 1200000, ["streamable-http", "stdio"], "https://github.com/upstash/context7")
skills = SkillMarketList("推荐技能", [s1], "skills.sh", "list")
s1 = SkillMarketCard("pdf", "anthropics/skills", "pdf", 259516, "PDF processing")`

    renderOpenUI(code, onAction)

    expect(await screen.findByText('Context7')).toBeInTheDocument()
    expect(screen.getByText('pdf')).toBeInTheDocument()

    const installBtns = screen.getAllByRole('button', { name: '安装' })
    expect(installBtns).toHaveLength(2)
    await user.click(installBtns[0])
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'InstallMCP',
        params: expect.objectContaining({ provider: 'featured', serverId: 'context7', name: 'Context7' }),
      }),
    )
    await user.click(installBtns[1])
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'InstallSkill',
        params: expect.objectContaining({ source: 'anthropics/skills', skillId: 'pdf', name: 'pdf' }),
      }),
    )
  })
})
