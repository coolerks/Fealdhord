import { useEffect, useLayoutEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Events } from '@wailsio/runtime'
import { useWorkspace } from '@/stores/workspace'
import { useMediaQuery } from '@/lib/environment'
import { applyActiveThemeCSS, DEFAULT_THEME_ID, THEME_DETAIL_QUERY_KEY, themesAPI, type AppliedEvent, type ChangedEvent } from '@/lib/themes'
import { toast } from '@/components/ui/toast-manager'

export const THEME_LIST_QUERY_KEY = ['themes', 'list'] as const

export function ThemeRuntime() {
  const client = useQueryClient()
  const appearance = useWorkspace(state => state.preferences?.theme)
  const lightThemeID = useWorkspace(state => state.preferences?.light_theme_id)
  const darkThemeID = useWorkspace(state => state.preferences?.dark_theme_id)
  const windowTranslucent = useWorkspace(state => state.preferences?.window_translucent_material ?? true)
  const defaultRadius = useWorkspace(state => state.preferences?.default_theme_radius || 'default')
  const defaultAccent = useWorkspace(state => state.preferences?.default_theme_accent || 'default')
  const defaultSurface = useWorkspace(state => state.preferences?.default_theme_surface || 'default')
  const defaultNavStyle = useWorkspace(state => state.preferences?.default_theme_nav_style || 'default')
  const defaultDensity = useWorkspace(state => state.preferences?.default_theme_density || 'default')
  const saveStatus = useWorkspace(state => state.saveStatus)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  const effectiveDark = appearance === 'dark' || ((appearance ?? 'system') === 'system' && systemDark)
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

  useLayoutEffect(() => {
    const activeID = css ? selectedID : DEFAULT_THEME_ID
    applyActiveThemeCSS(activeID, css ?? '')
    const ds = document.documentElement.dataset
    if (recommendedCodeTheme) {
      ds.themeCodeTheme = recommendedCodeTheme
    } else {
      delete ds.themeCodeTheme
    }
    const isDefault = activeID === DEFAULT_THEME_ID
    const syncDefaultAttr = (key: string, val: string) => {
      if (isDefault && val && val !== 'default') ds[key] = val
      else delete ds[key]
    }
    if (isDefault && !windowTranslucent) ds.windowMaterial = 'opaque'
    else delete ds.windowMaterial
    syncDefaultAttr('defaultRadius', defaultRadius)
    syncDefaultAttr('defaultAccent', defaultAccent)
    syncDefaultAttr('defaultSurface', defaultSurface)
    syncDefaultAttr('defaultNavStyle', defaultNavStyle)
    syncDefaultAttr('defaultDensity', defaultDensity)
  }, [css, recommendedCodeTheme, selectedID, windowTranslucent, defaultRadius, defaultAccent, defaultSurface, defaultNavStyle, defaultDensity])

  const unavailable = activeQuery.isError || (activeQuery.isSuccess && !css)
  useEffect(() => {
    if (selectedID !== DEFAULT_THEME_ID && unavailable && saveStatus === 'saved') {
      // Once the selection is saved, let the service repair unavailable bindings.
      void themesAPI.activeCSS().catch(() => {})
    }
  }, [selectedID, unavailable, saveStatus])

  useLayoutEffect(() => () => {
    applyActiveThemeCSS(DEFAULT_THEME_ID, '')
    const ds = document.documentElement.dataset
    delete ds.themeCodeTheme
    delete ds.windowMaterial
    delete ds.defaultRadius
    delete ds.defaultAccent
    delete ds.defaultSurface
    delete ds.defaultNavStyle
    delete ds.defaultDensity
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
          title: '已自动恢复默认主题',
          description: '当前激活的主题目录已删除或样式文件不可用，已回退为默认主题。',
        })
      }
    })

    const offApplied = Events.On('theme:applied', (event: { data?: AppliedEvent }) => {
      const payload = event?.data
      void syncPreferences()
      void client.invalidateQueries({ queryKey: THEME_LIST_QUERY_KEY })
      if (payload?.byAi) {
        const label = payload.appliedThemeName ? `「${payload.appliedThemeName}」` : '新主题'
        toast.add({
          title: `AI 已应用主题${label}`,
          description: '如不满意，可点击撤销恢复先前主题。',
          actionProps: {
            children: '撤销',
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
  }, [client])

  return null
}
