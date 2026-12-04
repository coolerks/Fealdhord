import { useEffect, useState } from 'react'

export const defaultCodeTheme = 'app'

const styles = import.meta.glob<string>([
  '/node_modules/highlight.js/styles/**/*.css',
  '!/node_modules/highlight.js/styles/**/*.min.css',
], { query: '?inline', import: 'default', exhaustive: true })

const themes = new Map(Object.entries(styles).map(([path, load]) => [
  path.split('/highlight.js/styles/')[1].slice(0, -4), load,
]))

export function availableCodeTheme(theme: string) {
  return themes.has(theme) ? theme : defaultCodeTheme
}

export const codeThemeOptions = [
  { value: defaultCodeTheme, label: '跟随应用' },
  ...Array.from(themes.keys()).sort().map(value => {
    const name = (value.split('/').at(-1) ?? value).replace(/(^|-)([a-z])/g, (_, boundary: string, letter: string) =>
      `${boundary ? ' ' : ''}${letter.toUpperCase()}`)
    return { value, label: value.startsWith('base16/') ? `Base16 · ${name}` : name, keywords: [value] }
  }),
]

function scopeRules(rules: CSSRuleList, scope: string) {
  for (const rule of rules) {
    if (rule.type === CSSRule.STYLE_RULE) {
      const style = rule as CSSStyleRule
      style.selectorText = style.selectorText.split(',').map(selector => `${scope} ${selector.trim()}`).join(', ')
    } else if (rule.type === CSSRule.MEDIA_RULE) {
      scopeRules((rule as CSSMediaRule).cssRules, scope)
    }
  }
}

export function useScopedCodeTheme(theme: string, scopePrefix: string, active: boolean, target = document) {
  const [loaded, setLoaded] = useState(defaultCodeTheme)
  const [appRecommended, setAppRecommended] = useState(() => target.documentElement.dataset.themeCodeTheme ?? '')

  useEffect(() => {
    if (theme !== defaultCodeTheme) return
    const sync = () => setAppRecommended(target.documentElement.dataset.themeCodeTheme ?? '')
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(target.documentElement, { attributes: true, attributeFilter: ['data-theme-code-theme'] })
    return () => observer.disconnect()
  }, [target, theme])

  const resolvedTheme = theme === defaultCodeTheme && appRecommended && themes.has(appRecommended) ? appRecommended : theme

  useEffect(() => {
    const load = themes.get(resolvedTheme)
    if (!active || !load) return

    let alive = true
    const style = target.createElement('style')
    // 应用选择器之前先保持禁用，避免目标容器以外的样式短暂变化。
    style.media = 'not all'
    style.dataset.codeThemeScope = `${scopePrefix}:${resolvedTheme}`
    void load().then(css => {
      if (!alive || !css.trim()) return
      style.textContent = css
      target.head.append(style)
      if (!style.sheet) {
        style.remove()
        return
      }
      scopeRules(style.sheet.cssRules, `${scopePrefix}[data-code-theme="${resolvedTheme}"]`)
      style.textContent = Array.from(style.sheet.cssRules, rule => rule.cssText).join('\n')
      style.media = 'all'
      setLoaded(resolvedTheme)
    }).catch(() => style.remove())

    return () => {
      alive = false
      style.remove()
    }
  }, [active, scopePrefix, resolvedTheme, target])

  return active && loaded === resolvedTheme ? resolvedTheme : defaultCodeTheme
}

export function useReaderCodeTheme(theme: string, hasBlocks: boolean) {
  return useScopedCodeTheme(theme, '.reader-html', hasBlocks)
}
