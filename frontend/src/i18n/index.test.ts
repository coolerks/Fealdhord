import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { choose, detect, languageOptions, pseudoText, startLanguage, translateUI, useLanguage, useUI } from './index'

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

it('语言自称为纯文字，提供语言代码与中英文搜索词', () => {
  expect(languageOptions.map(option => option.label)).toEqual([
    'English', '简体中文', '繁體中文', '日本語', '한국어', 'Español', 'Français', 'Deutsch', 'Português', 'Русский',
  ])
  for (const { value, keywords } of languageOptions) {
    expect(keywords).toContain(value)
    expect(keywords.some(term => /[a-z]/i.test(term) && term !== value)).toBe(true)
    expect(keywords.some(term => /\p{Script=Han}/u.test(term))).toBe(true)
  }
})

it('旧分类偏好保留简中，显式跟随系统优先，其他客户端设置不受影响', () => {
  const languages = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ko'])
  const key = 'fealdhord.ui-language'
  localStorage.removeItem(key)
  localStorage.setItem('overview.more', 'cards')
  const stop = startLanguage()
  try {
    expect(document.documentElement.lang).toBe('zh-Hans')
    choose('system')
    expect(document.documentElement.lang).toBe('ko')
    localStorage.setItem(key, 'de')
    window.dispatchEvent(new StorageEvent('storage', { key }))
    expect(document.documentElement.lang).toBe('de')
    expect(localStorage.getItem('overview.more')).toBe('cards')
  } finally {
    stop()
    languages.mockRestore()
    choose('zh-Hans')
    localStorage.removeItem(key)
    localStorage.removeItem('overview.more')
  }
})

it('伪本地化保留插值、复制指令及链接并扩展长度', () => {
  const text = 'Send `{{command}}` [Help](https://example.org)'
  expect(pseudoText(text)).toContain(text)
  expect(pseudoText(text).length).toBeGreaterThan(text.length * 1.3)
})

it('支持按语言复数规则选择形态并保留格式化数字', () => {
  try {
    choose('en')
    expect(translateUI('list_older', { days: '1', count: 1 })).toBe('Older than 1 day')
    expect(translateUI('list_older', { days: '7', count: 7 })).toBe('Older than 7 days')
    expect(translateUI('statsPanel_times', { n: '1', count: 1 })).toBe('1 time')
    expect(translateUI('statsPanel_times', { n: '1,234', count: 1234 })).toBe('1,234 times')
    choose('ru')
    expect(translateUI('layout_hours', { hours: '1', count: 1 })).toBe('Каждый 1 час')
    expect(translateUI('layout_hours', { hours: '2', count: 2 })).toBe('Каждые 2 часа')
    expect(translateUI('layout_hours', { hours: '6', count: 6 })).toBe('Каждые 6 часов')
    choose('zh-Hans')
    expect(translateUI('list_older', { days: '1', count: 1 })).toBe('早于 1 天')
  } finally {
    choose('zh-Hans')
    localStorage.removeItem('fealdhord.ui-language')
  }
})
