import { createInstance } from 'i18next'
import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh-Hans.json'
import { describe, expect, it } from 'vitest'
import { openuiLibrary } from '@/features/chat/openui/library'
import { buildTodayMarkdown, formatDayKey, formatPeriod, formatDuration, shiftDateKey, TODAY_MODULES, TODAY_STYLES } from './today-types'
import type { SnapshotResult } from './today-types'

describe('Today helpers & OpenUI integration', () => {
  it('exposes 4 distinct styles and 10 customizable modules', () => {
    expect(TODAY_STYLES.map(s => s.id)).toEqual(['bento', 'editorial', 'digest', 'focus'])
    expect(TODAY_MODULES.length).toBe(10)
  })

  it('localizes calendar dates and known snapshot periods without changing custom text', () => {
    expect(formatDayKey('2024-01-01', 'en', true)).toBe('Monday')
    expect(formatPeriod('上周今天', 'en')).toBe('last week')
    expect(formatPeriod('2 年前今天', 'en')).toBe('2 years ago')
    expect(formatPeriod('特别刊', 'fr')).toBe('特别刊')
  })

  it('formats durations and shifts date keys accurately', () => {
    expect(formatDuration(4500, 'en')).toBe('1 hr 15 min')
    expect(formatDuration(45, 'ja')).toContain('秒')
    expect(formatDuration(0)).toBe('0 分钟')
    expect(formatDuration(45)).toBe('45 秒')
    expect(formatDuration(300)).toBe('5 分钟')
    expect(formatDuration(4500)).toBe('1 小时 15 分')
    expect(shiftDateKey('2026-12-13', -1)).toBe('2026-12-12')
    expect(shiftDateKey('2026-12-13', 1)).toBe('2026-12-14')
  })

  it('builds readable markdown digest from snapshot', () => {
    const snap: SnapshotResult = {
      date_key: '2026-12-13',
      display_date: '12月13日',
      weekday: '周日',
      is_today: true,
      window_mode: 'today',
      ai_available: false,
      stats: {
        total_articles: 3,
        unread_articles: 2,
        read_articles: 1,
        reading_seconds: 600,
        session_reads: 1,
        streak_days: 4,
        week_days: [],
      },
      picks: [
        {
          id: 'a1',
          feed_id: 'f1',
          feed_title: '技术专栏',
          title: '架构演进笔记',
          url: 'https://example.com/a1',
          sort_at: 0,
          published_at: 0,
          is_read: false,
          is_favorite: false,
          read_minutes: 6,
          length_bucket: 'medium',
          pick_reason: '深度长文',
        },
      ],
      rare_gems: [],
      topics: [],
      read_later: [],
      read_later_total: 0,
      on_this_day: [],
      today_notes: [],
      feed_pulse: { active_feeds: [], failed_feeds: [] },
      articles: [],
      active_dates: [],
      fingerprint: 'fp',
    }
    const instance = createInstance()
    void instance.init({ lng: 'zh-Hans', initAsync: false, resources: { en: { translation: en }, 'zh-Hans': { translation: zh } } })
    const md = buildTodayMarkdown(snap, (key, values) => instance.t(key, values ?? {}), 'zh-Hans')
    const english = buildTodayMarkdown(snap, (key, values) => instance.t(key, { ...values, lng: 'en' }), 'en')
    expect(english).toContain('# Fealdhord Daily')
    expect(english).toContain('[架构演进笔记](https://example.com/a1)')
    expect(english).not.toContain('周日')
    expect(md).toContain('# 折栈日报 · 2026-12-13（周日）')
    expect(md).toContain('[架构演进笔记](https://example.com/a1)')
    expect(md).toContain('连续阅读 4 天')
  })

  it('registers Today domain components in OpenUI library', () => {
    const names = Object.keys(openuiLibrary.components)
    for (const name of ['DailyDigestCard', 'TopicClusterCard', 'ReadingPaceCard', 'OnThisDayCard', 'RareGemCard']) {
      expect(names).toContain(name)
    }
  })
})
