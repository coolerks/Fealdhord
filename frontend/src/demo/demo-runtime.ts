import type { PreviewIcon } from '../../bindings/github.com/coolerks/Fealdhord/internal/feed/service'
import type { ArticleItem, BriefingRequest, SnapshotRequest, SnapshotResult } from '../../bindings/github.com/coolerks/Fealdhord/internal/today/models'
import { formatDateKey } from '../features/today/today-types'
import { BINDING_ID_MAP } from './binding-map.generated'
import { DEMO_BUILTIN_THEMES } from './builtin-themes.generated'
import {
  createInitialDemoArticles,
  createInitialDemoPreferences,
  DEMO_CATEGORIES,
  DEMO_CONVERSATIONS,
  DEMO_FEEDS,
  DEMO_HIGHLIGHTS,
  DEMO_MESSAGES,
  DEMO_TODAY_DATE_KEY,
  type DemoArticleRecord,
} from './demo-data'
import type { Preferences } from '../../bindings/github.com/coolerks/Fealdhord/internal/settings/models'

type EventListener = (event: { name: string; data: unknown }) => void

const listeners = new Map<string, Set<EventListener>>()

export function emitDemoEvent(name: string, data: unknown) {
  const set = listeners.get(name)
  if (!set) return
  for (const fn of set) {
    try {
      fn({ name, data })
    } catch {
      // 演示模式事件回调错误不阻塞主流程
    }
  }
}

export function onDemoEvent(name: string, listener: EventListener): () => void {
  let set = listeners.get(name)
  if (!set) {
    set = new Set()
    listeners.set(name, set)
  }
  set.add(listener)
  return () => {
    set?.delete(listener)
  }
}

interface CustomPreviewOverride {
  themeId: string
  mode: 'light' | 'dark'
  css: string
}

let preferences: Preferences = createInitialDemoPreferences()
let preferencesRevision = 1
let articles: DemoArticleRecord[] = createInitialDemoArticles()
const highlights = [...DEMO_HIGHLIGHTS]
const conversations = [...DEMO_CONVERSATIONS]
const messagesMap: Record<string, unknown[]> = structuredClone(DEMO_MESSAGES)
let previewOverride: CustomPreviewOverride | null = null

let netproxyConfig = {
  mode: 'system',
  scheme: 'http',
  host: '',
  port: '',
  username: '',
  password_set: false,
}

let updaterConfig = {
  channel: 'alpha',
  auto_check: true,
  auto_download: true,
  custom_base_url: '',
  ignored_version: '',
  last_checked_at: new Date().toISOString(),
}

export function setDemoThemeOverride(override: CustomPreviewOverride | null) {
  previewOverride = override
  if (override) {
    preferences = {
      ...preferences,
      theme: override.mode,
      light_theme_id: override.mode === 'light' ? override.themeId : preferences.light_theme_id,
      dark_theme_id: override.mode === 'dark' ? override.themeId : preferences.dark_theme_id,
    }
    preferencesRevision++
    emitDemoEvent('fealdhord:theme-applied', {
      lightThemeId: preferences.light_theme_id,
      darkThemeId: preferences.dark_theme_id,
      appearance: override.mode,
    })
  }
}

export function resetDemoState() {
  preferences = createInitialDemoPreferences()
  preferencesRevision++
  articles = createInitialDemoArticles()
}

function ok<T>(data: T) {
  return { ok: true, data, error: null, request_id: `demo_${Date.now()}` }
}

function toLibraryArticle(a: DemoArticleRecord) {
  return {
    revision: 1,
    feed_id: a.feed_id,
    url: a.url,
    title_matches: null,
    id: a.id,
    title: a.title,
    translated_title: a.translated_title,
    feed_title: a.feed_title,
    summary: a.summary,
    translated_summary: a.translated_summary,
    featured: {
      article_id: a.id,
      score: a.score,
      importance: 0.94,
      relevance: 0.92,
      depth: 0.95,
      actionability: 0.9,
      information_gain: 0.96,
      verdict: 'featured',
      reason: a.score_reason,
      summary: a.summary,
      model_name: 'GPT-5',
      evaluated_at: new Date(a.sort_at_sec * 1000).toISOString(),
    },
    sort_at: new Date(a.sort_at_sec * 1000).toISOString(),
    is_read: a.is_read,
    is_favorite: a.is_favorite,
    cover: a.cover,
  }
}

function toTodayArticle(a: DemoArticleRecord, timestamp: number): ArticleItem {
  return {
    id: a.id,
    feed_id: a.feed_id,
    feed_title: a.feed_title,
    title: a.title,
    url: a.url,
    author: a.author,
    summary: a.summary,
    category_id: a.category_id,
    category_name: a.category_name,
    category_color: a.category_color,
    sort_at: timestamp,
    published_at: timestamp,
    is_read: a.is_read,
    is_favorite: a.is_favorite,
    read_minutes: a.read_minutes,
    length_bucket: a.read_minutes <= 4 ? 'quick' : a.read_minutes <= 7 ? 'medium' : 'deep',
    score: a.score,
    score_reason: a.score_reason,
    pick_reason: a.score_reason,
    translated_title: a.translated_title,
    translated_summary: a.translated_summary,
    translation_status: 'completed',
  }
}

function findTheme(id: string) {
  return DEMO_BUILTIN_THEMES.find((t) => t.id === id) ?? DEMO_BUILTIN_THEMES[0]
}

function toThemeSummary(t: (typeof DEMO_BUILTIN_THEMES)[number]) {
  return {
    manifest: {
      id: t.id,
      name: t.name,
      description: t.description,
      author: t.author,
      version: t.version,
      modes: t.modes,
      source: t.source,
      category: t.category,
      preview: t.preview,
      codeTheme: t.codeTheme,
    },
    builtin: true,
    source: 'builtin',
    hasLight: true,
    hasDark: true,
    hasReadme: Boolean(t.readme),
    revision: t.revision,
  }
}

function buildTodaySnapshot(date?: string): SnapshotResult {
  const now = new Date()
  const today = formatDateKey(now)
  const dateKey = date || today
  const day = new Date(dateKey + 'T12:00:00')
  const isToday = dateKey === today
  // 阅读库演示记录使用秒，Today 使用毫秒。历史预览复用样例的本地时刻。
  const timestamp = (seconds: number) => {
    const time = new Date(seconds * 1000)
    if (!isToday) time.setFullYear(day.getFullYear(), day.getMonth(), day.getDate())
    return time.getTime()
  }
  const todayItems = articles.map((a) => toTodayArticle(a, timestamp(a.sort_at_sec)))
  const unread = articles.filter((a) => !a.is_read).length
  const read = articles.length - unread
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (6 - i))
    return {
      date_key: formatDateKey(d),
      label: ['一', '二', '三', '四', '五', '六', '日'][d.getDay() === 0 ? 6 : d.getDay() - 1],
      reading_seconds: 900 + i * 240,
      articles_read: 3 + (i % 4),
      active: true,
    }
  })

  return {
    date_key: dateKey,
    display_date: dateKey,
    weekday: day.toLocaleDateString('zh-CN', { weekday: 'long' }),
    is_today: isToday,
    window_mode: isToday ? 'today' : 'date',
    ai_available: true,
    stats: {
      total_articles: articles.length,
      unread_articles: unread,
      read_articles: read,
      reading_seconds: 2280,
      session_reads: 4,
      streak_days: 7,
      week_days: weekDays,
    },
    picks: todayItems.slice(0, 4),
    rare_gems: [
      {
        article: todayItems[4],
        posts_last_30d: 1,
        frequency_note: '42 天未更新的宝藏源今日上新',
      },
    ],
    topics: [
      {
        id: 'topic-local-first',
        title: '本地优先架构与桌面性能',
        kind: 'keyword',
        articles: [todayItems[0], todayItems[3]],
      },
      {
        id: 'topic-design',
        title: '多主题设计系统与排版美学',
        kind: 'category',
        articles: [todayItems[1], todayItems[4]],
      },
    ],
    read_later: [todayItems[5]],
    read_later_total: 1,
    on_this_day: [],
    today_notes: highlights.map((h) => ({
      id: h.id,
      article_id: h.article_id,
      article_title: h.article_title,
      feed_title: h.feed_title,
      quote: h.quote,
      note: h.note,
      color: h.color,
      updated_at: timestamp(h.updated_at_sec),
    })),
    feed_pulse: {
      active_feeds: DEMO_FEEDS.slice(0, 4).map((f, idx) => ({
        feed_id: f.id,
        title: f.title,
        icon: '',
        article_count: 2 - (idx % 2),
        unread_count: idx % 2 === 0 ? 1 : 0,
      })),
      failed_feeds: [],
    },
    articles: todayItems,
    active_dates: weekDays.map((w) => ({
      date_key: w.date_key,
      article_count: articles.length,
      read_seconds: w.reading_seconds,
      note_count: highlights.length,
    })),
    briefing: {
      date_key: dateKey,
      fingerprint: `demo-fp-${dateKey}`,
      model_name: 'GPT-5',
      generated_at: timestamp(Math.floor(now.getTime() / 1000) - 600),
      stale: false,
      sources: articles.slice(0, 3).map((a) => ({
        id: a.id,
        title: a.translated_title || a.title,
        feed: a.feed_title,
        date: dateKey,
      })),
      report: {
        summary: {
          text: '今日订阅重点集中在「本地优先 SQLite 检索优化」「18 套多流派主题令牌体系」以及「桌面端离线生成式 UI 审批边界」，同时低频宝藏源《东方造物与纸墨》时隔 42 天恢复更新。',
          refs: [1, 2, 3],
        },
        highlights: [
          { text: 'SQLite WAL + FTS5 组合可实现十万级文章库 2ms 级检索与零阻塞后台刷新。', refs: [1] },
          { text: '多主题系统通过完整设计令牌与离线资产托管保证浅/深色高对比度与零外部泄漏。', refs: [2] },
          { text: '离线 OpenUI 卡片配合按工具审批边界，兼顾 AI 洞察表达力与本机操作可控性。', refs: [3] },
        ],
        topics: [
          { text: '本地优先架构演进与跨平台桌面分发实践', refs: [1] },
          { text: '设计令牌、排版节奏与低疲劳长文阅读体验', refs: [2] },
        ],
        questions: [
          { text: '对比不同翻译引擎在代码与行内链接保留上的表现？', refs: [1] },
        ],
      },
    },
    fingerprint: `demo-fp-${dateKey}`,
  }
}

export async function dispatchDemoCall(id: number, ...args: unknown[]): Promise<unknown> {
  const method = BINDING_ID_MAP[id] || ''
  switch (method) {
    // --- app ---
    case 'app/bootstrapservice.GetInfo':
      return ok({
        name: '折栈',
        version: '0.1.0-alpha.57',
        wails_version: '3.0.0',
        platform: 'darwin',
        architecture: 'arm64',
        install_kind: 'app_bundle',
      })

    // --- settings ---
    case 'settings/service.Get':
      return ok({ preferences: { ...preferences }, revision: preferencesRevision })
    case 'settings/service.Update': {
      const req = args[0] as { preferences?: Partial<Preferences> } | undefined
      if (req?.preferences) {
        preferences = { ...preferences, ...req.preferences }
        preferencesRevision++
      }
      return ok({ preferences: { ...preferences }, revision: preferencesRevision })
    }
    case 'settings/service.ListSystemFonts':
      return [
        { family: 'PingFang SC', displayName: '苹方-简' },
        { family: 'Noto Serif SC', displayName: '思源宋体' },
        { family: 'LXGW WenKai', displayName: '霞鹜文楷' },
        { family: 'JetBrains Mono', displayName: 'JetBrains Mono' },
      ]

    // --- theme ---
    case 'theme/api.List':
      return DEMO_BUILTIN_THEMES.map(toThemeSummary)
    case 'theme/api.Get': {
      const themeId = String(args[0] || 'default')
      const found = findTheme(themeId)
      return {
        summary: toThemeSummary(found),
        lightCss: previewOverride?.themeId === themeId && previewOverride.mode === 'light' ? previewOverride.css : found.lightCss,
        darkCss: previewOverride?.themeId === themeId && previewOverride.mode === 'dark' ? previewOverride.css : found.darkCss,
        readmeMarkdown: found.readme,
      }
    }
    case 'theme/api.ActiveCSS': {
      const light = findTheme(preferences.light_theme_id || 'default')
      const dark = findTheme(preferences.dark_theme_id || 'default')
      return {
        lightThemeId: light.id,
        darkThemeId: dark.id,
        lightCss: previewOverride?.mode === 'light' ? previewOverride.css : light.lightCss,
        darkCss: previewOverride?.mode === 'dark' ? previewOverride.css : dark.darkCss,
        lightCodeTheme: light.codeTheme?.light || '',
        darkCodeTheme: dark.codeTheme?.dark || '',
        lightRevision: previewOverride?.mode === 'light' ? `override-${Date.now()}` : light.revision,
        darkRevision: previewOverride?.mode === 'dark' ? `override-${Date.now()}` : dark.revision,
      }
    }
    case 'theme/api.Apply': {
      const lightId = String(args[0] || 'default')
      const darkId = String(args[1] || 'default')
      preferences = { ...preferences, light_theme_id: lightId, dark_theme_id: darkId }
      preferencesRevision++
      emitDemoEvent('fealdhord:theme-applied', { lightThemeId: lightId, darkThemeId: darkId })
      return null
    }
    case 'theme/api.ResetToDefault':
      preferences = { ...preferences, light_theme_id: 'default', dark_theme_id: 'default' }
      preferencesRevision++
      emitDemoEvent('fealdhord:theme-applied', { lightThemeId: 'default', darkThemeId: 'default' })
      return null
    case 'theme/api.Dir':
      return '~/Library/Application Support/Fealdhord/themes'

    // --- navigation & feeds ---
    case 'navigation/service.List':
      return ok({
        totals: {
          total: articles.length,
          unread: articles.filter((a) => !a.is_read).length,
          favorites: articles.filter((a) => a.is_favorite).length,
        },
        categories: DEMO_CATEGORIES.map((c, index) => ({
          id: c.id,
          parent_id: '',
          name: c.name,
          icon: c.icon,
          color: c.color,
          description: '',
          sort_position: index,
          revision: 1,
          total: articles.filter((a) => a.category_id === c.id).length,
          unread: articles.filter((a) => a.category_id === c.id && !a.is_read).length,
        })),
        feeds: DEMO_FEEDS.map((f) => ({
          id: f.id,
          title: f.title,
          total: articles.filter((a) => a.feed_id === f.id).length,
          unread: articles.filter((a) => a.feed_id === f.id && !a.is_read).length,
        })),
      })
    case 'feed/service.RefreshIcons': return { run_id: 0, running: false, cancelled: false, failed: false, total: 0, updated: 0, kept: 0 }
    case 'feed/service.PreviewIcon':
      return '' satisfies Awaited<ReturnType<typeof PreviewIcon>>
    case 'feed/service.List':
      return ok({ items: DEMO_FEEDS, categories: DEMO_CATEGORIES })
    case 'feed/service.Get': {
      const id = (args[0] as { id?: string })?.id
      return ok(DEMO_FEEDS.find((f) => f.id === id) ?? DEMO_FEEDS[0])
    }

    // --- library ---
    case 'library/service.List':
    case 'library/service.Query': {
      const req = (args[0] as { scope?: string; scope_id?: string; filter?: string; search?: string } | undefined) || {}
      let list = [...articles]
      if (req.scope === 'category' && req.scope_id) {
        list = list.filter((a) => a.category_id === req.scope_id)
      } else if (req.scope === 'feed' && req.scope_id) {
        list = list.filter((a) => a.feed_id === req.scope_id)
      } else if (req.scope === 'favorites') {
        list = list.filter((a) => a.is_favorite)
      } else if (req.scope === 'featured') {
        list = list.filter((a) => a.score >= 8.5)
      } else if (req.scope === 'read_later') {
        list = list.filter((a) => a.feed_id === 'feed-read-later')
      }
      if (req.filter === 'unread') list = list.filter((a) => !a.is_read)
      if (req.search) {
        const q = req.search.toLowerCase()
        list = list.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.translated_title.toLowerCase().includes(q) ||
            a.summary.toLowerCase().includes(q),
        )
      }
      return ok({
        items: list.map(toLibraryArticle),
        total: list.length,
        has_more: false,
        next_cursor: '',
      })
    }
    case 'library/service.Get':
    case 'library/service.GetArticleMetadata': {
      const req = args[0] as { id?: string; article_id?: string } | undefined
      const aid = req?.id || req?.article_id || 'demo-art-1'
      const found = articles.find((a) => a.id === aid) ?? articles[0]
      return ok(toLibraryArticle(found))
    }
    case 'library/service.SetRead': {
      const req = args[0] as { article_id?: string; value?: boolean } | undefined
      const found = articles.find((a) => a.id === req?.article_id)
      if (found) found.is_read = Boolean(req?.value)
      return ok(found ? toLibraryArticle(found) : null)
    }
    case 'library/service.SetFavorite': {
      const req = args[0] as { article_id?: string; value?: boolean } | undefined
      const found = articles.find((a) => a.id === req?.article_id)
      if (found) found.is_favorite = Boolean(req?.value)
      return ok(found ? toLibraryArticle(found) : null)
    }
    case 'library/service.ListHighlights': {
      const req = args[0] as { article_id?: string } | undefined
      const list = req?.article_id
        ? highlights.filter((h) => h.article_id === req.article_id)
        : highlights
      return ok({ items: list, total: list.length })
    }
    case 'library/service.CreateHighlight': {
      const req = (args[0] as Record<string, unknown>) || {}
      const item = {
        id: `hl-${Date.now()}`,
        article_id: String(req.article_id || 'demo-art-1'),
        article_title: articles[0].translated_title,
        feed_title: articles[0].feed_title,
        quote: String(req.quote || ''),
        note: String(req.note || ''),
        color: String(req.color || '#fef08a'),
        side: String(req.side || 'original'),
        prefix: '',
        suffix: '',
        start_offset: Number(req.start_offset || 0),
        end_offset: Number(req.end_offset || 0),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        updated_at_sec: Math.floor(Date.now() / 1000),
      }
      highlights.unshift(item)
      return ok(item)
    }
    case 'library/service.ListArchivedArticles':
      return ok({ items: [], total: 0 })
    case 'library/service.GetReadingStats': {
      const today = new Date()
      const heatmap = Array.from({ length: 60 }, (_, idx) => {
        const d = new Date(today.getTime() - (59 - idx) * 86400_000)
        const key = d.toISOString().slice(0, 10)
        const wave = (idx * 7 + 3) % 5
        return {
          day_key: key,
          reading_seconds: wave === 0 ? 420 : wave * 680,
          articles_read: wave + 1,
          articles_added: wave + 2,
          ai_calls: wave + 1,
        }
      })
      return ok({
        range: '30d',
        heatmap_year: 0,
        heatmap_start: heatmap[0].day_key,
        heatmap_end: heatmap[heatmap.length - 1].day_key,
        available_years: [today.getFullYear()],
        overview: {
          total_reading_seconds: 18420,
          daily_average_seconds: 2631,
          articles_read: 42,
          total_sessions: 56,
          reread_count: 9,
          reread_articles: 6,
          current_streak_days: 7,
          longest_streak_days: 14,
          active_days: 26,
        },
        heatmap,
        categories: [
          { category_id: 'cat-arch', name: '工程与架构', color: '#2563eb', reading_seconds: 8640, articles_read: 18, sessions: 24 },
          { category_id: 'cat-ai', name: 'AI 与端侧智能', color: '#7c3aed', reading_seconds: 5820, articles_read: 14, sessions: 19 },
          { category_id: 'cat-design', name: '设计与排版', color: '#a94434', reading_seconds: 3960, articles_read: 10, sessions: 13 },
        ],
        feeds: [
          { feed_id: 'feed-local-first', title: 'Local-First Software', reading_seconds: 5120, articles_read: 11, sessions: 15 },
          { feed_id: 'feed-ai-eng', title: 'Agentic Systems Review', reading_seconds: 4680, articles_read: 9, sessions: 12 },
          { feed_id: 'feed-type', title: 'Typography & Grid', reading_seconds: 3420, articles_read: 8, sessions: 11 },
        ],
        reread_articles: [
          {
            article_id: 'demo-art-1',
            title: '本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索',
            feed_title: 'Local-First Software',
            read_sessions: 4,
            reread_count: 3,
            reading_seconds: 1480,
            last_read_at: Math.floor(Date.now() / 1000) - 3600,
          },
        ],
        hourly_distribution: [120, 60, 0, 0, 0, 0, 180, 540, 1320, 1860, 1540, 960, 720, 1140, 1480, 1260, 980, 840, 660, 920, 1420, 1680, 1120, 480],
        ai: {
          total_calls: 128,
          input_tokens: 94200,
          output_tokens: 34200,
          chat_turns: 46,
          tool_calls: 38,
          translation_count: 24,
          summary_count: 32,
          evaluation_count: 26,
          by_feature: [
            { feature: 'chat', label: 'AI 对话助手', calls: 46, input_tokens: 42000, output_tokens: 16800 },
            { feature: 'summary', label: '文章与分类摘要', calls: 32, input_tokens: 22400, output_tokens: 7600 },
            { feature: 'evaluation', label: '五维精选评估', calls: 26, input_tokens: 15800, output_tokens: 4200 },
            { feature: 'translation', label: '双语流式翻译', calls: 24, input_tokens: 14000, output_tokens: 5600 },
          ],
          by_model: [
            { model_id: 'demo-gpt-5', model_name: 'GPT-5', provider_name: 'OpenAI', calls: 84, input_tokens: 68200, output_tokens: 24600 },
            { model_id: 'demo-claude-sonnet', model_name: 'Claude Sonnet 4', provider_name: 'Anthropic', calls: 44, input_tokens: 26000, output_tokens: 9600 },
          ],
        },
      })
    }
    case 'library/service.GetReadingDayDetail':
      return ok({
        day_key: (args[0] as { day_key?: string })?.day_key || DEMO_TODAY_DATE_KEY,
        reading_seconds: 2280,
        articles_read: 4,
        articles_added: 6,
        ai_calls: 8,
        articles: [
          {
            article_id: 'demo-art-1',
            title: '本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索',
            feed_title: 'Local-First Software',
            reading_seconds: 860,
            sessions: 2,
          },
        ],
      })
    case 'library/service.ScanStorage':
      return ok({
        database_bytes: 18 * 1024 * 1024,
        media_cache_bytes: 42 * 1024 * 1024,
        reader_cache_bytes: 6 * 1024 * 1024,
        translation_cache_bytes: 4 * 1024 * 1024,
        summary_cache_bytes: 2 * 1024 * 1024,
        total_articles: articles.length,
      })

    // --- reader ---
    case 'reader/service.Get':
    case 'reader/service.Extract': {
      const req = args[0] as { article_id?: string; mode?: string } | undefined
      const found = articles.find((a) => a.id === req?.article_id) ?? articles[0]
      return ok({
        article_id: found.id,
        html: found.html,
        text: found.text,
        mode: req?.mode || 'original',
        has_cached: true,
        has_full_feed_body: true,
        has_original: true,
        source_version: 'v1',
        resource_urls: {},
      })
    }

    // --- today ---
    case 'today/service.Snapshot':
      return buildTodaySnapshot((args[0] as SnapshotRequest | undefined)?.date)
    case 'today/service.GenerateBriefing':
      return buildTodaySnapshot((args[0] as BriefingRequest | undefined)?.date).briefing
    case 'today/service.EarlierArticles':
      return { items: [], has_more: false, next_before_sort_at: 0 }

    // --- summary & translation ---
    case 'articlesummary/service.Get':
    case 'articlesummary/service.Generate':
      return ok({
        article_id: (args[0] as { article_id?: string })?.article_id || 'demo-art-1',
        summary: '本文探讨了本地优先桌面应用如何借助 SQLite WAL + FTS5 实现毫秒级检索，并通过 W3C 双锚点保障双语高亮批注的稳定性。',
        model_name: 'GPT-5',
        status: 'completed',
      })
    case 'articlesummary/service.Overview': {
      const req = (args[0] as { category?: string }) || {}
      const topicId = req.category || 'cat-arch'
      const scoped = topicId.startsWith('feed:')
        ? articles.filter(a => a.feed_id === topicId.slice(5))
        : articles.filter(a => a.category_id === topicId)
      const list = scoped.length > 0 ? scoped : articles.slice(0, 4)
      const sources = list.map((a, idx) => ({
        id: a.id,
        title: a.translated_title || a.title,
        feed: a.feed_title,
        date: new Date(a.sort_at_sec * 1000 - idx * 86400_000).toISOString().slice(0, 10),
      }))
      const reading: Record<string, { excerpt: string; read: boolean; favorite: boolean; score: number; reason: string }> = {}
      for (const a of list) {
        reading[a.id] = {
          excerpt: a.translated_summary || a.summary,
          read: a.is_read,
          favorite: a.is_favorite,
          score: a.score,
          reason: a.score_reason,
        }
      }
      const refsAll = sources.map((_, i) => i + 1)
      const firstRef = [1]
      const secondRef = sources.length > 1 ? [2] : [1]
      const isDesign = topicId === 'cat-design' || topicId === 'feed:feed-type' || topicId === 'feed:feed-paper'
      const isAI = topicId === 'cat-ai' || topicId === 'feed:feed-ai-eng'
      const summaryText = isDesign
        ? '本期「设计与排版」聚焦多风格设计令牌的对比度一致性与自然光留白阅读体验，两篇高分长文共同勾勒出桌面端阅读美学的核心方法论。'
        : isAI
          ? '本期「AI 与端侧智能」围绕离线生成式 UI、五维精选评估与按工具粒度权限审批展开，展示个人知识助手如何在高交互力与本地安全之间取得平衡。'
          : '本期「工程与架构」重点剖析 SQLite WAL + FTS5 本地优先检索引擎与 Wails v3 跨平台打包分发架构，提供从毫秒级查询到三渠道自动更新的完整工程实践。'

      return {
        reading,
        notes: highlights
          .filter(h => list.some(a => a.id === h.article_id))
          .map(h => ({
            id: h.id,
            article: h.article_id,
            title: h.article_title,
            quote: h.quote,
            note: h.note,
            color: h.color,
          })),
        sources,
        more: false,
        fingerprint: `demo-overview-${topicId}-v1`,
        report: {
          summary: { text: summaryText, refs: refsAll },
          topics: isDesign
            ? [
                { text: '18 套美学流派设计令牌与对比度校验', refs: firstRef },
                { text: '宣纸花笺与屏幕低疲劳留白节奏', refs: secondRef },
              ]
            : isAI
              ? [
                  { text: '离线 OpenUI 生成式组件架构', refs: firstRef },
                  { text: '工具权限审批边界与工作区文件托管', refs: firstRef },
                ]
              : [
                  { text: 'SQLite WAL 并发写入与 FTS5 毫秒检索', refs: firstRef },
                  { text: 'Wails v3 跨平台打包与三渠道自动更新', refs: secondRef },
                ],
          questions: [
            { text: '如何在离线桌面客户端中兼顾十万级全文检索延迟与后台抓取并发？', refs: firstRef },
            { text: '无苹果/Windows 签名证书时，如何实现安全可校验的跨平台更新链路？', refs: secondRef },
          ],
          events: [
            { text: `《${sources[0]?.title ?? '本地优先阅读引擎'}》入选本期高分精选，给出可直接复用的核心架构方案。`, refs: firstRef },
            ...(sources[1]
              ? [{ text: `《${sources[1].title}》补充了跨平台工程分发与长期可维护性视角。`, refs: secondRef }]
              : []),
          ],
          progress: [
            { text: '本地优先存储与离线沙箱模式已形成可落地的桌面工程标准，零等待交互成为核心竞争力。', refs: refsAll },
          ],
          picks: [
            { text: `首选精读《${sources[0]?.title ?? '本地优先阅读引擎'}》：信息增量最高，附带完整实现细节与性能实测数据。`, refs: firstRef },
          ],
        },
      }
    }
    case 'translation/api.Get':
      return ok({ status: 'idle', blocks: [], target_language: 'zh-CN' })
    case 'translation/api.Providers':
      return [
        { id: 'ai', name: 'AI 模型流式翻译', free: false },
        { id: 'edge', name: 'Microsoft Edge 翻译', free: true },
        { id: 'google', name: 'Google 翻译', free: true },
        { id: 'azure', name: 'Microsoft Azure', free: false },
        { id: 'aliyun', name: '阿里云机器翻译', free: false },
      ]
    case 'translation/api.ListProviderConfigs':
      return []
    case 'translation/api.Languages':
      return [
        { code: 'zh-CN', name: '简体中文' },
        { code: 'en', name: 'English' },
        { code: 'ja', name: '日本語' },
      ]

    // --- chat ---
    case 'chat/api.List':
      return conversations
    case 'chat/api.Groups':
      return [{ id: 'grp-demo', name: '每日知识整理', icon: 'folder', color: '#2563eb', folders: [] }]
    case 'chat/api.Messages': {
      const id = String(args[0] || 'conv-demo-1')
      return messagesMap[id] ?? []
    }
    case 'chat/api.ActiveConversationIDs':
    case 'chat/api.GroupConversations':
    case 'chat/api.ArchivedGroups':
    case 'chat/api.ListScheduledConversations':
      return []
    case 'chat/api.ListContextConversations':
      return conversations.slice(0, 1)
    case 'chat/api.Archived':
      return { items: [], hasMore: false }
    case 'chat/api.DefaultWorkspaceDir':
      return '~/Documents/Fealdhord'
    case 'chat/api.WorkspaceInfo':
      return { root: '~/Documents/Fealdhord', exists: true }
    case 'chat/api.ListWorkspaceDir':
      return { entries: [], hasMore: false }
    case 'chat/api.ContextStatus':
      return {
        budget: { context: 128000, inputLimit: 119808, outputReserve: 8192, estimated: false },
        history: 2,
        used: 3420,
        contextAfter: 3420,
        summary: '',
        pins: [],
        lastInput: 1840,
        autoCompact: true,
        lastModel: 'GPT-5',
      }
    case 'chat/api.Send': {
      const req = (args[0] as { conversationId?: string; text?: string }) || {}
      const cid = req.conversationId || 'conv-demo-1'
      const list = (messagesMap[cid] = messagesMap[cid] || [])
      list.push({
        id: `msg-u-${Date.now()}`,
        role: 'user',
        text: req.text || '',
        status: 'completed',
        errorCode: '',
        modelName: 'GPT-5',
        createdAt: Date.now(),
      })
      list.push({
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        text: '当前运行在纯前端演示沙箱中。下载并安装折栈桌面端后，配置任意兼容 OpenAI / Anthropic / Gemini 的模型即可开启完整本地工具调用与实时流式对话。',
        status: 'completed',
        errorCode: '',
        modelName: 'GPT-5',
        createdAt: Date.now() + 100,
      })
      emitDemoEvent('fealdhord:chat-update', { conversationId: cid })
      return { accepted: true }
    }

    // --- ai config & article ai ---
    case 'aiconfig/api.List':
      return {
        providers: [
          {
            id: 'prov-openai',
            name: 'OpenAI (示例)',
            protocol: 'openai',
            baseUrl: 'https://api.openai.com/v1',
            enabled: true,
            hasCredential: true,
            revision: 1,
          },
        ],
        models: [
          {
            id: 'demo-gpt-5',
            providerId: 'prov-openai',
            name: 'gpt-5',
            displayName: 'GPT-5',
            enabled: true,
            revision: 1,
            reasoningLevels: [
              { label: '低', value: 'low' },
              { label: '中', value: 'medium' },
              { label: '高', value: 'high' },
            ],
          },
        ],
        assignments: [
          { task: 'chat', modelId: 'demo-gpt-5' },
          { task: 'summary', modelId: 'demo-gpt-5' },
          { task: 'translation', modelId: 'demo-gpt-5' },
          { task: 'assessment', modelId: 'demo-gpt-5' },
          { task: 'overview', modelId: 'demo-gpt-5' },
        ],
      }
    case 'articleai/api.Settings':
      return {
        classification: false,
        featured: true,
        prompt: '',
        revision: 1,
        requestsPerHour: 10,
        tokensPerHour: 5000,
        minimumImportance: 7,
        minimumRelevance: 7,
        autoTranslate: false,
        autoTranslateScope: 'title_summary',
        translateOnOpen: false,
        translationTargetLang: 'zh-CN',
        translationPrompt: '',
        translationBatchKiB: null,
        translationEngine: 'ai',
        summary: {
          onOpen: false,
          hanLimit: 600,
          englishLimit: 350,
        },
      }
    case 'articleai/api.AssessmentOverview':
      return { status: 'idle', evaluated: 6, pending: 0, featured: 4, counts: {}, requests: 0, tokens: 0, items: [], batches: [], feeds: {} }
    case 'articleai/api.AssessmentRules':
      return { preference: { inclusion: '' }, categories: [] }

    // --- backup ---
    case 'backup/service.GetConfig':
      return {
        device_id: 'demo-device',
        device_name: 'Fealdhord Demo',
        local_restore_keep_count: 3,
        s3: {
          enabled: false,
          endpoint: '',
          bucket: '',
          prefix: '',
          region: 'auto',
          access_key_id: '',
          path_style: false,
          schedule_time: '03:00',
          keep_count: 7,
          include_media: false,
        },
        has_s3_secret: false,
        has_backup_password: false,
        keyring_available: false,
        status: {},
      }
    case 'backup/service.ListRestoreBackups':
      return []

    // --- appagent / mcp / skills ---
    case 'appagent/api.PendingActions':
    case 'appagent/api.PendingPlans':
    case 'appagent/api.PendingQuestions':
    case 'appagent/api.MCPClients':
    case 'appagent/api.Skills':
    case 'appagent/api.ToolPermissions':
    case 'appagent/api.Grants':
    case 'appagent/api.RecentAudit':
      return []
    case 'appagent/api.ToolList':
      return [
        { name: 'article.list', title: '列出文章', description: '按分类、订阅或已读状态检索本地文章库', category: '阅读库', risk: 'read' },
        { name: 'article.get', title: '读取正文', description: '获取指定文章的完整正文与元数据', category: '阅读库', risk: 'read' },
        { name: 'article.search', title: '全文检索', description: '基于 SQLite FTS5 毫秒级检索本地文章', category: '阅读库', risk: 'read' },
        { name: 'feed.list', title: '列出订阅源', description: '读取所有已订阅源及未读计数', category: '订阅', risk: 'read' },
      ]
    case 'appagent/api.MCPServer':
      return {
        config: {
          enabled: true,
          external: false,
          address: '127.0.0.1',
          port: 19320,
          tls: false,
          certificate: '',
          privateKey: '',
          tools: ['article.list', 'article.get', 'article.search', 'feed.list'],
        },
        url: 'http://127.0.0.1:19320/mcp',
      }
    case 'appagent/api.ShellSettings':
      return {
        defaultShell: 'zsh',
        options: [
          { id: 'zsh', label: 'Zsh', path: '/bin/zsh' },
          { id: 'bash', label: 'Bash', path: '/bin/bash' },
        ],
        customPath: '',
        customAvailable: true,
      }

    // --- netproxy ---
    case 'netproxy/service.Get':
      return { ...netproxyConfig }
    case 'netproxy/service.Save': {
      const input = (args[0] as Partial<typeof netproxyConfig>) || {}
      netproxyConfig = { ...netproxyConfig, ...input }
      return { ...netproxyConfig }
    }

    // --- updater ---
    case 'updater/service.GetConfig':
      return { ...updaterConfig }
    case 'updater/service.SaveConfig': {
      const input = (args[0] as Partial<typeof updaterConfig>) || {}
      updaterConfig = { ...updaterConfig, ...input }
      return { ...updaterConfig }
    }
    case 'updater/service.GetStatus':
      return {
        current_version: '0.1.0-alpha.57',
        install_kind: 'app_bundle',
        default_base_url: 'https://fealdhord.vercel.app',
        platform: 'darwin',
        arch: 'arm64',
        can_self_replace: true,
        config: { ...updaterConfig },
        last_check: null,
        progress: { phase: 'idle', downloaded_bytes: 0, total_bytes: 0, percent: 0, can_self_replace: true },
      }
    case 'updater/service.Check':
      return {
        has_update: false,
        current_version: '0.1.0-alpha.57',
        latest_version: '0.1.0-alpha.57',
        tag: 'v0.1.0-alpha.57',
        channel: updaterConfig.channel,
        release_channel: 'alpha',
        install_kind: 'app_bundle',
        can_self_replace: true,
        published_at: new Date().toISOString(),
        release_url: 'https://github.com/coolerks/Fealdhord/releases',
        notes: '当前已是最新演示版本。',
        source_url: 'https://fealdhord.vercel.app/updates/alpha.json',
        fallback_used: false,
        ignored: false,
        checked_at: new Date().toISOString(),
      }

    // --- refresh / notification / logs / media ---
    case 'refresh/api.Current':
    case 'refresh/api.Get':
      return ok({ status: 'idle', total: 0, completed: 0, failed: 0 })
    case 'notification/api.ListChannels':
    case 'notification/api.ListRules':
    case 'notification/api.ListTasks':
    case 'notification/api.ListLocalNotices':
    case 'notification/api.ListDeliveries':
    case 'notification/api.ListRuns':
      return []
    case 'applog/api.Recent':
    case 'applog/api.QueryRange':
    case 'applog/api.AvailableDates':
      return []
    case 'applog/api.StorageStatus':
      return { healthy: true, dir: '~/Library/Application Support/Fealdhord/logs' }
    case 'media/api.CacheSize':
      return ok({ bytes: 42 * 1024 * 1024 })

    default:
      // 兜底：避免未知方法抛异常导致演示中断
      return ok(null)
  }
}
