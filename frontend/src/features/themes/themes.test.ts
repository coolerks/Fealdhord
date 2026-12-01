import { describe, expect, it } from 'vitest'
import { applyActiveThemeCSS, DEFAULT_THEME_ID, resolveThemeAssetURL } from '@/lib/themes'

describe('theme runtime helpers', () => {
  it('applyActiveThemeCSS injects and removes style element cleanly', () => {
    applyActiveThemeCSS('paper', ':root { --background: #f8f4ec; }')
    expect(document.documentElement.dataset.colorTheme).toBe('paper')
    const style = document.getElementById('fealdhord-theme')
    expect(style).toBeInstanceOf(HTMLStyleElement)
    expect(style?.textContent).toContain('--background: #f8f4ec')

    applyActiveThemeCSS(DEFAULT_THEME_ID, '')
    expect(document.documentElement.dataset.colorTheme).toBe('default')
    expect(document.getElementById('fealdhord-theme')).toBeNull()
  })

  it('resolveThemeAssetURL normalizes relative asset paths with revision', () => {
    expect(resolveThemeAssetURL('my-theme', './images/preview light.png', 'abc123'))
      .toBe('/themes/my-theme/assets/images/preview%20light.png?v=abc123')
    expect(resolveThemeAssetURL('my-theme', 'images/100%25%20preview.png'))
      .toBe('/themes/my-theme/assets/images/100%25%20preview.png')
    expect(resolveThemeAssetURL('my-theme', '../other.png')).toBeUndefined()
    expect(resolveThemeAssetURL('my-theme', 'https://example.invalid/preview.png')).toBeUndefined()
  })
})
