import type { useUI } from '@/i18n'

// 沿用已有模型的默认配置。用户自定义的参数或名称原样展示。
export const defaultReasoningLevels = [
  { label: '低', value: 'low' }, { label: '中', value: 'medium' },
  { label: '高', value: 'high' }, { label: '超高', value: 'xhigh' },
]

const keys = ['modelUI_low', 'modelUI_medium', 'modelUI_high', 'modelUI_xhigh'] as const

export function effortLabel(level: { label: string; value: string }, t: ReturnType<typeof useUI>) {
  const index = defaultReasoningLevels.findIndex(item => item.value === level.value && item.label === level.label)
  return index < 0 ? level.label : t(keys[index])
}
