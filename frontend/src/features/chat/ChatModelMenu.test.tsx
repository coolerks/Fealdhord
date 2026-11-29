import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ModelDetails } from '@/features/settings/ModelMetadata'
import { ChatModelMenu } from './ChatModelMenu'

describe('ChatModelMenu & ModelDetails', () => {
  const options = [
    {
      value: 'm1',
      label: 'DeepSeek V4.1 Flash',
      providerName: 'OpenRouter',
      hoverContent: (
        <div>
          <p>DeepSeek V4.1 Flash</p>
          <ModelDetails
            providerName="OpenRouter"
            metadata={{ context: 128000, outputLimit: 8192, source: 'Pi' }}
          />
        </div>
      ),
    },
    {
      value: 'm2',
      label: 'DeepSeek V4.1 Flash',
      providerName: '官方直连',
      hoverContent: (
        <div>
          <p>DeepSeek V4.1 Flash</p>
          <ModelDetails
            providerName="官方直连"
            metadata={{ context: 128000, source: '手动' }}
          />
        </div>
      ),
    },
  ]

  it('hides provider in trigger by default and shows it when enabled', () => {
    const { rerender } = render(
      <ChatModelMenu
        modelOptions={options}
        selectedModel={options[0]}
        effortOptions={[]}
        defaultEffortValue=":default"
        onSelectModel={vi.fn()}
        onSelectEffort={vi.fn()}
      />,
    )

    const trigger = screen.getByRole('button', { name: '聊天模型' })
    expect(trigger).toHaveTextContent('DeepSeek V4.1 Flash')
    expect(trigger).not.toHaveTextContent('OpenRouter')

    rerender(
      <ChatModelMenu
        modelOptions={options}
        selectedModel={options[0]}
        effortOptions={[]}
        defaultEffortValue=":default"
        showProviderInTrigger
        onSelectModel={vi.fn()}
        onSelectEffort={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: '聊天模型' })).toHaveTextContent('OpenRouter')
  })

  it('shows provider names in model picker dropdown to distinguish same-name models', async () => {
    const user = userEvent.setup()
    render(
      <ChatModelMenu
        modelOptions={options}
        selectedModel={options[0]}
        effortOptions={[]}
        defaultEffortValue=":default"
        onSelectModel={vi.fn()}
        onSelectEffort={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '聊天模型' }))
    await user.click(await screen.findByRole('button', { name: '选择模型' }))

    expect(await screen.findByText('OpenRouter')).toBeInTheDocument()
    expect(screen.getByText('官方直连')).toBeInTheDocument()
  })

  it('renders 供应商 and 信息来源 labels in ModelDetails', () => {
    render(
      <ModelDetails
        providerName="OpenRouter"
        metadata={{ context: 256000, outputLimit: 65536, source: 'Pi' }}
      />,
    )

    expect(screen.getByText('供应商')).toBeInTheDocument()
    expect(screen.getByText('OpenRouter')).toBeInTheDocument()
    expect(screen.getByText('信息来源')).toBeInTheDocument()
    expect(screen.getByText('Pi')).toBeInTheDocument()
    expect(screen.queryByText('来源')).not.toBeInTheDocument()
  })
})
