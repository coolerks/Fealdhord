import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AnimatedNumber } from '@/components/animated-number'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { MorphingContent, ShakeContainer } from '@/components/ui/morphing-state'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

describe('P0 动效基础原语', () => {
  beforeEach(() => {
    document.documentElement.dataset.motion = 'full'
  })

  afterEach(() => {
    cleanup()
    delete document.documentElement.dataset.motion
  })

  it('Tabs 在 full 模式下渲染滑动指示器，支持独立切换并尊重 indicator={false} 与降级模式', async () => {
    const user = userEvent.setup()
    const { container, rerender } = render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">选项 A</TabsTrigger>
          <TabsTrigger value="b">选项 B</TabsTrigger>
        </TabsList>
      </Tabs>,
    )

    const tabA = screen.getByRole('tab', { name: '选项 A' })
    const tabB = screen.getByRole('tab', { name: '选项 B' })
    expect(tabA).toHaveAttribute('aria-selected', 'true')
    expect(tabA.querySelector('[aria-hidden="true"]')).not.toBeNull()

    await user.click(tabB)
    expect(tabB).toHaveAttribute('aria-selected', 'true')
    expect(tabB.querySelector('[aria-hidden="true"]')).not.toBeNull()

    rerender(
      <Tabs defaultValue="a">
        <TabsList indicator={false}>
          <TabsTrigger value="a">选项 A</TabsTrigger>
          <TabsTrigger value="b">选项 B</TabsTrigger>
        </TabsList>
      </Tabs>,
    )
    expect(container.querySelector('[data-slot="tabs-trigger"] > [aria-hidden="true"]')).toBeNull()

    document.documentElement.dataset.motion = 'subtle'
    rerender(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">选项 A</TabsTrigger>
          <TabsTrigger value="b">选项 B</TabsTrigger>
        </TabsList>
      </Tabs>,
    )
    expect(container.querySelector('[data-slot="tabs-trigger"] > [aria-hidden="true"]')).toBeNull()
  })

  it('AnimatedNumber 支持按位渲染、格式化与数值更新', () => {
    const { container, rerender } = render(<AnimatedNumber value={16} format={v => `${v} 篇`} />)
    expect(container.textContent).toBe('16 篇')
    expect(screen.getByLabelText('16 篇')).toBeInTheDocument()

    rerender(<AnimatedNumber value={125} format={v => `${v} 篇`} />)
    expect(container.textContent).toBe('125 篇')

    document.documentElement.dataset.motion = 'off'
    rerender(<AnimatedNumber value={9} />)
    expect(container.textContent).toBe('9')
  })

  it('AnimatedCollapse 根据 open 控制内容显示并兼容 off 模式', () => {
    document.documentElement.dataset.motion = 'off'
    const { rerender } = render(
      <AnimatedCollapse open={false}>
        <p>折叠内容</p>
      </AnimatedCollapse>,
    )
    expect(screen.queryByText('折叠内容')).not.toBeInTheDocument()

    rerender(
      <AnimatedCollapse open>
        <p>折叠内容</p>
      </AnimatedCollapse>,
    )
    expect(screen.getByText('折叠内容')).toBeInTheDocument()
  })

  it('MorphingContent 正常切换文案，ShakeContainer 仅在 full 模式触发抖动', () => {
    const animateSpy = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation)
    HTMLElement.prototype.animate = animateSpy

    const { rerender } = render(
      <ShakeContainer trigger={0}>
        <MorphingContent stateKey="copy">复制</MorphingContent>
      </ShakeContainer>,
    )
    expect(screen.getByText('复制')).toBeInTheDocument()
    expect(animateSpy).not.toHaveBeenCalled()

    rerender(
      <ShakeContainer trigger={1}>
        <MorphingContent stateKey="copied">已复制</MorphingContent>
      </ShakeContainer>,
    )
    expect(screen.getByText('已复制')).toBeInTheDocument()
    expect(animateSpy).toHaveBeenCalledTimes(1)

    document.documentElement.dataset.motion = 'subtle'
    rerender(
      <ShakeContainer trigger={2}>
        <MorphingContent stateKey="copied">已复制</MorphingContent>
      </ShakeContainer>,
    )
    expect(animateSpy).toHaveBeenCalledTimes(1)
  })
})
