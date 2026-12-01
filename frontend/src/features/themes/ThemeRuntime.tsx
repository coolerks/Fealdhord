import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Events } from '@wailsio/runtime'
import { useWorkspace } from '@/stores/workspace'
import { useMediaQuery } from '@/lib/environment'
import { applyActiveThemeCSS, DEFAULT_THEME_ID, themesAPI, type AppliedEvent, type ChangedEvent } from '@/lib/themes'
import { preferencesAPI } from '@/lib/preferences'
import { toast } from '@/components/ui/toast-manager'

export const THEME_LIST_QUERY_KEY = ['themes', 'list'] as const
export const THEME_ACTIVE_CSS_QUERY_KEY = ['themes', 'active-css'] as const

export function ThemeRuntime() {
  const client = useQueryClient()
  const preferences = useWorkspace(state => state.preferences)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  const lightThemeID = preferences?.light_theme_id || DEFAULT_THEME_ID
  const darkThemeID = preferences?.dark_theme_id || DEFAULT_THEME_ID
  const effectiveDark = preferences ? (preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark)) : systemDark

  const activeQuery = useQuery({
    queryKey: [...THEME_ACTIVE_CSS_QUERY_KEY, lightThemeID, darkThemeID],
    queryFn: () => themesAPI.activeCSS(),
    enabled: Boolean(preferences),
    staleTime: Infinity,
    retry: false,
  })

  useEffect(() => {
    const data = activeQuery.data
    const activeId = effectiveDark ? (data?.darkThemeId || darkThemeID) : (data?.lightThemeId || lightThemeID)
    const activeCSS = effectiveDark ? (data?.darkCss ?? '') : (data?.lightCss ?? '')
    applyActiveThemeCSS(activeId, activeCSS)
    const recommendedCodeTheme = effectiveDark ? (data?.darkCodeTheme ?? '') : (data?.lightCodeTheme ?? '')
    if (recommendedCodeTheme) {
      document.documentElement.dataset.themeCodeTheme = recommendedCodeTheme
    } else {
      delete document.documentElement.dataset.themeCodeTheme
    }
  }, [activeQuery.data, effectiveDark, lightThemeID, darkThemeID])

  useEffect(() => {
    const syncPreferences = async () => {
      try {
        const snapshot = await preferencesAPI.get()
        useWorkspace.getState().initialize(snapshot)
      } catch {
        // 忽略后台同步失败
      }
    }

    const offChanged = Events.On('theme:changed', (event: { data?: ChangedEvent }) => {
      const payload = event?.data
      void client.invalidateQueries({ queryKey: THEME_LIST_QUERY_KEY })
      void client.invalidateQueries({ queryKey: THEME_ACTIVE_CSS_QUERY_KEY })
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
      void client.invalidateQueries({ queryKey: THEME_ACTIVE_CSS_QUERY_KEY })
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
