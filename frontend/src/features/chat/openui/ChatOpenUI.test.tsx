import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useWorkspace } from '@/stores/workspace'
import { preferencesFixture } from '@/test/fixtures'
import { ChatMarkdown } from '../ChatMarkdown'
import { formatOpenUIAssistantMessage } from './actions'
import type { OpenUIActionPayload } from './actions'
import { ChatOpenUI } from './ChatOpenUI'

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
      'modeField = FormField("风格", RadioGroup("style", [{value: "brief", label: "精简要点"}, {value: "deep", label: "深度解读"}]))',
    ].join('\n')

    render(
      <TooltipProvider>
        <ChatOpenUI code={code} streaming={false} onAction={onAction} />
      </TooltipProvider>,
    )

    const input = await screen.findByPlaceholderText('输入主题')
    await userEvent.type(input, 'AI 工程')
    await userEvent.click(screen.getByRole('radio', { name: /深度解读/ }))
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
})
