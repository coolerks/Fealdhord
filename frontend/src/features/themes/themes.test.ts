import { describe, expect, it } from 'vitest'
import { applyActiveThemeCSS, buildScopedPreviewCSS, DEFAULT_THEME_ID, resolveThemeAssetURL } from '@/lib/themes'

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

  it('buildScopedPreviewCSS scopes :root and rules without leaking globally', () => {
    const scope = '.theme-preview-scope[data-preview-theme="paper"][data-preview-mode="light"]'
    const output = buildScopedPreviewCSS(
      ':root { --background: #f8f4ec; } .reader-html h1 { color: #2c251e; }',
      scope,
    )
    expect(output).toContain(scope)
    expect(output).toContain(`${scope} .reader-html h1`)
    expect(output).not.toMatch(/^:root\b/m)
  })

  it('resolveThemeAssetURL normalizes relative asset paths with revision', () => {
    expect(resolveThemeAssetURL('my-theme', './images/preview light.png', 'abc123'))
      .toBe('/themes/my-theme/assets/images/preview%20light.png?v=abc123')
  })
})
