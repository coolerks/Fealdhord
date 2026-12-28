import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnimatedNumber } from '@/components/animated-number'
import { DURATION_NORMAL, durationMs, durationSec, readMotionMode } from './motion-tokens'

describe('motion-tokens', () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion
  })

  it('按 full / subtle / off 与退出比例计算时长', () => {
    expect(durationMs('full', DURATION_NORMAL)).toBe(220)
    expect(durationMs('full', DURATION_NORMAL, true)).toBe(143)
    expect(durationMs('subtle', DURATION_NORMAL)).toBe(100)
    expect(durationMs('subtle', DURATION_NORMAL, true)).toBe(65)
    expect(durationMs('off', DURATION_NORMAL)).toBe(0)
    expect(durationSec('off', DURATION_NORMAL, true)).toBe(0)
  })

  it('从 html[data-motion] 读取当前动效档位', () => {
    expect(readMotionMode()).toBe('full')
    document.documentElement.dataset.motion = 'subtle'
    expect(readMotionMode()).toBe('subtle')
    document.documentElement.dataset.motion = 'off'
    expect(readMotionMode()).toBe('off')
  })
})

describe('AnimatedNumber', () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion
    vi.restoreAllMocks()
  })

  it('数值变化时在 full 档按方向位移并可中断，在 off 档不启动动画', () => {
    const cancel = vi.fn()
    const animate = vi.fn<(keyframes: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) => Animation>(() => ({ cancel }) as unknown as Animation)
    const proto = HTMLElement.prototype as { animate?: typeof Element.prototype.animate }
    const original = proto.animate
    proto.animate = animate as unknown as typeof Element.prototype.animate
    try {
      document.documentElement.dataset.motion = 'full'
      const { rerender } = render(<AnimatedNumber value={3} />)
      expect(animate).not.toHaveBeenCalled()

      rerender(<AnimatedNumber value={5} />)
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate.mock.calls[0]?.[0]).toEqual([
        expect.objectContaining({ transform: 'translateY(75%)' }),
        expect.objectContaining({ opacity: 1, transform: 'translateY(0%)' }),
      ])

      rerender(<AnimatedNumber value={2} />)
      expect(cancel).toHaveBeenCalledTimes(1)
      expect(animate).toHaveBeenCalledTimes(2)
      expect(animate.mock.calls[1]?.[0]).toEqual([
        expect.objectContaining({ transform: 'translateY(-75%)' }),
        expect.objectContaining({ opacity: 1, transform: 'translateY(0%)' }),
      ])

      document.documentElement.dataset.motion = 'subtle'
      rerender(<AnimatedNumber value={4} />)
      expect(animate).toHaveBeenCalledTimes(3)
      expect(animate.mock.calls[2]?.[0]).toEqual([{ opacity: 0.25 }, { opacity: 1 }])

      document.documentElement.dataset.motion = 'off'
      rerender(<AnimatedNumber value={9} />)
      expect(animate).toHaveBeenCalledTimes(3)
    } finally {
      if (original) proto.animate = original
      else delete proto.animate
    }
  })
})
