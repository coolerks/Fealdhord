import * as Service from '../../bindings/github.com/coolerks/Fealdhord/internal/settings/service'
import type { Preferences as NativePreferences, Snapshot as NativeSnapshot, SystemFont } from '../../bindings/github.com/coolerks/Fealdhord/internal/settings/models'
import { unwrap } from './api'
export type Preferences = Omit<NativePreferences, 'reader_toolbar_pinned'> & { reader_toolbar_pinned: string[] }
export type Snapshot = Omit<NativeSnapshot, 'preferences'> & { preferences: Preferences }
export type { SystemFont }

function normalizeSnapshot(snapshot: NativeSnapshot): Snapshot {
  const preferences = snapshot.preferences
  return {
    ...snapshot,
    preferences: {
      ...preferences,
      light_theme_id: preferences.light_theme_id || 'default',
      dark_theme_id: preferences.dark_theme_id || 'default',
      reader_toolbar_pinned: preferences.reader_toolbar_pinned ?? ['refresh', 'favorite', 'translate', 'summary', 'ai'],
      today_style: preferences.today_style || 'bento',
      today_hidden_modules: preferences.today_hidden_modules ?? [],
      today_briefing_refresh_hours: preferences.today_briefing_refresh_hours ?? 0,
      today_excluded_categories: preferences.today_excluded_categories ?? [],
      today_excluded_feeds: preferences.today_excluded_feeds ?? [],
      default_startup_scope: preferences.default_startup_scope ?? '',
      system_notification_mode: preferences.system_notification_mode || 'background',
      bell_badge_mode: preferences.bell_badge_mode || 'count',
      ai_completion_notifications_enabled: preferences.ai_completion_notifications_enabled ?? true,
      command_palette_show_tabs: preferences.command_palette_show_tabs ?? true,
      search_jump_to_match: preferences.search_jump_to_match ?? true,
      onboarding_completed: preferences.onboarding_completed ?? false,
    },
  }
}

export const preferencesAPI = {
  async get(): Promise<Snapshot> { return normalizeSnapshot(unwrap(await Service.Get())) },
  async update(preferences: Preferences, revision: number): Promise<Snapshot> {
    return normalizeSnapshot(unwrap(await Service.Update({ preferences, revision })))
  },
  async listSystemFonts(signal: AbortSignal): Promise<SystemFont[]> {
    return (await Service.ListSystemFonts().cancelOn(signal)) ?? []
  },
}
