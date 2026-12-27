import { useUI } from '@/i18n'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Events } from '@wailsio/runtime'
import { useWorkspace } from '@/stores/workspace'
import { desktopPlatform, useMediaQuery } from '@/lib/environment'
import { readMotionMode, type MotionMode } from '@/lib/motion-tokens'
import { applyActiveThemeCSS, DEFAULT_THEME_ID, THEME_DETAIL_QUERY_KEY, themesAPI, type AppliedEvent, type ChangedEvent } from '@/lib/themes'
import { toast } from '@/components/ui/toast-manager'
import { applyDefaultThemeAttributes, useDefaultThemeAttributes } from './defaultThemeAttributes'

export const THEME_LIST_QUERY_KEY = ['themes', 'list'] as const

export function ThemeRuntime({ motionMode }: { motionMode?: MotionMode }) {
  const uiText = useUI()
  const client = useQueryClient()
  const appearance = useWorkspace(state => state.preferences?.theme ?? 'system')
  const lightThemeID = useWorkspace(state => state.preferences?.light_theme_id)
  const darkThemeID = useWorkspace(state => state.preferences?.dark_theme_id)
  const defaultAttributes = useDefaultThemeAttributes()
  const saveStatus = useWorkspace(state => state.saveStatus)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  const effectiveDark = appearance === 'dark' || (appearance === 'system' && systemDark)
  const selectedID = (effectiveDark ? darkThemeID : lightThemeID) || DEFAULT_THEME_ID

  const activeQuery = useQuery({
    queryKey: [...THEME_DETAIL_QUERY_KEY, selectedID],
    queryFn: () => themesAPI.get(selectedID),
    enabled: selectedID !== DEFAULT_THEME_ID,
    staleTime: 30_000,
    retry: false,
  })
  const detail = selectedID !== DEFAULT_THEME_ID && !activeQuery.isError &&
    activeQuery.data?.summary.manifest.id === selectedID ? activeQuery.data : undefined
  const css = effectiveDark ? detail?.darkCss : detail?.lightCss
  const codeTheme = detail?.summary.manifest.codeTheme
  const recommendedCodeTheme = css && (effectiveDark ? codeTheme?.dark : codeTheme?.light)

  const waitingForTheme = selectedID !== DEFAULT_THEME_ID && activeQuery.isPending
  const applied = useRef<{
    id: string
    css: string
    appearance: string
    dark: boolean
    codeTheme: string | undefined
    attributes: ReturnType<typeof useDefaultThemeAttributes> | undefined
  } | null>(null)
  useLayoutEffect(() => {
    const previous = applied.current
    if (previous && waitingForTheme) return
    const activeID = css ? selectedID : DEFAULT_THEME_ID
    const attributes = activeID === DEFAULT_THEME_ID ? defaultAttributes : undefined
    const themeCSS = css ?? ''
    if (previous?.id === activeID && previous.css === themeCSS && previous.appearance === appearance &&
        previous.dark === effectiveDark && previous.codeTheme === recommendedCodeTheme &&
        previous.attributes === attributes) return

    const apply = () => {
      const root = document.documentElement
      root.classList.toggle('dark', effectiveDark)
      root.dataset.theme = appearance
      root.style.colorScheme = effectiveDark ? 'dark' : 'light'
      applyActiveThemeCSS(activeID, themeCSS)
      if (recommendedCodeTheme) {
        root.dataset.themeCodeTheme = recommendedCodeTheme
      } else {
        delete root.dataset.themeCodeTheme
      }
      applyDefaultThemeAttributes(root, attributes)
      applied.current = { id: activeID, css: themeCSS, appearance, dark: effectiveDark, codeTheme: recommendedCodeTheme, attributes }
    }

    const platform = desktopPlatform()
    if (previous && (platform === 'mac' || platform === 'windows') &&
        (motionMode ?? readMotionMode()) !== 'off' && typeof document.startViewTransition === 'function') {
      try {
        let current = true
        const transition = document.startViewTransition(() => { if (current) apply() })
        return () => {
          current = false
          transition.skipTransition()
        }
      } catch {
        // WebView 无法建立过渡时即时应用。
      }
    }
    apply()
  }, [appearance, css, defaultAttributes, effectiveDark, motionMode, recommendedCodeTheme, selectedID, waitingForTheme])

  const unavailable = activeQuery.isError || (activeQuery.isSuccess && !css)
  useEffect(() => {
    if (selectedID !== DEFAULT_THEME_ID && unavailable && saveStatus === 'saved') {
      // Once the selection is saved, let the service repair unavailable bindings.
      void themesAPI.activeCSS().catch(() => {})
    }
  }, [selectedID, unavailable, saveStatus])

  useLayoutEffect(() => () => {
    applied.current = null
    applyActiveThemeCSS(DEFAULT_THEME_ID, '')
    const root = document.documentElement
    root.classList.remove('dark')
    root.style.removeProperty('color-scheme')
    delete root.dataset.theme
    delete root.dataset.themeCodeTheme
    applyDefaultThemeAttributes(root)
  }, [])

  useEffect(() => {
    const syncPreferences = async () => {
      try {
        await useWorkspace.getState().synchronizePreferences()
      } catch {
        // 忽略后台同步失败
      }
    }

    const offChanged = Events.On('theme:changed', (event: { data?: ChangedEvent }) => {
      const payload = event?.data
      void client.invalidateQueries({ queryKey: THEME_LIST_QUERY_KEY })
      void client.invalidateQueries({ queryKey: payload?.themeId ? [...THEME_DETAIL_QUERY_KEY, payload.themeId] : THEME_DETAIL_QUERY_KEY })
      if (payload?.reason === 'fallback') {
        void syncPreferences()
        toast.add({
          title: uiText('theme_fallback'),
          description: uiText('theme_reason'),
        })
      }
    })

    const offApplied = Events.On('theme:applied', (event: { data?: AppliedEvent }) => {
      const payload = event?.data
      void syncPreferences()
      void client.invalidateQueries({ queryKey: THEME_LIST_QUERY_KEY })
      if (payload?.byAi) {
        toast.add({
          title: payload.appliedThemeName ? uiText('theme_applied', { name: payload.appliedThemeName }) : uiText('theme_fresh'),
          description: uiText('theme_undo'),
          actionProps: {
            children: uiText('menu_undo'),
            onClick: () => {
              void themesAPI.apply(
                payload.prevLightThemeId || DEFAULT_THEME_ID,
                payload.prevDarkThemeId || DEFAULT_THEME_ID,
                payload.prevAppearance || '',
              )
            },
          },
        })
      }
    })

    return () => {
      offChanged()
      offApplied()
    }
  }, [client, uiText])

  return null
}
