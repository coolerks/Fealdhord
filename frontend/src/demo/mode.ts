export type DemoScene = 'today' | 'articles' | 'reader' | 'category' | 'chat' | 'settings' | 'notes'

export interface DemoParams {
  enabled: boolean
  embeddedPreview: boolean
  embedMode: 'full' | 'panel'
  widget: '' | DemoScene
  scene: DemoScene
  todayStyle: 'bento' | 'editorial' | 'digest' | 'focus'
  settingsTab: string
  themeId: string
  mode: 'light' | 'dark'
  articleId: string
  categoryId: string
}

export function isDemoMode(): boolean {
  if (import.meta.env.MODE === 'demo') return true
  if (typeof window === 'undefined') return false
  try {
    const params = new URLSearchParams(window.location.search)
    return params.get('demo') === '1' || params.get('demo') === 'true'
  } catch {
    return false
  }
}

export function readDemoParams(): DemoParams {
  const enabled = isDemoMode()
  if (typeof window === 'undefined') {
    return {
      enabled,
      embeddedPreview: false,
      embedMode: 'full',
      widget: '',
      scene: 'today',
      todayStyle: 'bento',
      settingsTab: 'appearance',
      themeId: 'default',
      mode: 'light',
      articleId: 'demo-art-1',
      categoryId: 'cat-arch',
    }
  }
  const params = new URLSearchParams(window.location.search)
  const validScenes = new Set<DemoScene>(['today', 'articles', 'reader', 'category', 'chat', 'settings', 'notes'])

  const rawWidget = params.get('widget') || ''
  const widget = (validScenes.has(rawWidget as DemoScene) ? rawWidget : '') as DemoParams['widget']

  const rawScene = params.get('scene') || widget || 'today'
  const scene = (validScenes.has(rawScene as DemoScene) ? rawScene : 'today') as DemoScene

  const rawStyle = params.get('todayStyle') || 'bento'
  const validStyles = new Set(['bento', 'editorial', 'digest', 'focus'])
  const todayStyle = (validStyles.has(rawStyle) ? rawStyle : 'bento') as DemoParams['todayStyle']

  const rawMode = params.get('mode') || params.get('previewMode') || 'light'
  const mode: 'light' | 'dark' = rawMode === 'dark' ? 'dark' : 'light'

  return {
    enabled,
    embeddedPreview: params.get('embeddedPreview') === '1',
    embedMode: params.get('embed') === 'panel' ? 'panel' : 'full',
    widget,
    scene,
    todayStyle,
    settingsTab: params.get('settingsTab') || 'appearance',
    themeId: params.get('theme') || params.get('previewTheme') || 'default',
    mode,
    articleId: params.get('article') || 'demo-art-1',
    categoryId: params.get('category') || 'cat-arch',
  }
}
