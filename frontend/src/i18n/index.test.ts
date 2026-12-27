import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { choose, detect, languageOptions, startLanguage, useLanguage, useUI } from './index'

it('按首选顺序识别脚本、地区及无效输入', () => {
  expect(detect(['bad!', 'it-IT', 'de-AT', 'fr'])).toBe('de')
  expect(detect(['it'])).toBe('en')
  for (const tag of ['zh', 'zh_CN', 'zh-SG', 'zh-Hans-HK']) expect(detect([tag])).toBe('zh-Hans')
  for (const tag of ['zh-HK', 'zh-MO', 'zh-TW', 'zh-Hant-CN']) expect(detect([tag])).toBe('zh-Hant')
})

it('十语切换、重启恢复与系统变化', () => {
  const languages = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-CA'])
  let stop = startLanguage()
  const { result, unmount } = renderHook(() => [useLanguage(), useUI()('language')])
  try {
    expect(result.current).toEqual(['system', 'Langue de l’interface'])
    const labels = new Set()
    for (const { value } of languageOptions) {
      act(() => choose(value))
      labels.add(result.current[1])
      expect(document.documentElement.lang).toBe(value)
    }
    expect(labels.size).toBe(10)
    stop()
    act(() => { stop = startLanguage() })
    expect(result.current[0]).toBe('ru')
    act(() => choose('fr'))
    languages.mockReturnValue(['ja'])
    act(() => { window.dispatchEvent(new Event('languagechange')) })
    expect(result.current[0]).toBe('fr')
    act(() => choose('system'))
    expect(result.current).toEqual(['system', '表示言語'])
    languages.mockReturnValue(['zh-HK'])
    act(() => { window.dispatchEvent(new Event('languagechange')) })
    expect(result.current[1]).toBe('介面語言')
  } finally {
    unmount()
    stop()
    languages.mockRestore()
    choose('zh-Hans')
    localStorage.removeItem('fealdhord.ui-language')
  }
})
