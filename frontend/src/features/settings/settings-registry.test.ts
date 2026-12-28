import { describe, expect, it } from 'vitest'
import en from '@/i18n/locales/en.json'
import { SETTINGS_REGISTRY, searchSettingsRegistry, translateSetting } from './settings-registry'

describe('设置搜索国际化', () => {
  const messages: Record<string, string> = en
  const t = (key: string) => messages[key] ?? key

  it('所有设置条目都有英文标题并保留原文别名与定位标识', () => {
    for (const item of SETTINGS_REGISTRY) {
      const localized = translateSetting(item, t)
      expect(localized.label, item.id).not.toMatch(/\p{Script=Han}/u)
      expect(localized.keywords).toContain(item.label)
      expect(localized.id).toBe(item.id)
    }
  })

  it('主题方案可按当前语言或中文别名搜索', () => {
    for (const query of ['Theme gallery', '主题方案']) {
      const results = searchSettingsRegistry(query, t)
      expect(results.some(({ item }) => item.id === 'appearance:theme-gallery' && item.label === en.look_gallery)).toBe(true)
    }
  })
})
