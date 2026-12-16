import type { Preferences } from '../../bindings/github.com/coolerks/Fealdhord/internal/settings/models'
import { readDemoParams } from './mode'

const nowMs = Date.now()
const nowSec = Math.floor(nowMs / 1000)
const nowIso = new Date(nowMs).toISOString()
const todayKey = nowIso.slice(0, 10)

export function createInitialDemoPreferences(): Preferences {
  const params = readDemoParams()
  const initialScope =
    params.scene === 'category'
      ? 'category'
      : params.scene === 'notes'
        ? 'notes'
        : params.scene === 'articles' || params.scene === 'reader'
          ? 'all'
          : 'today'

  return {
    developer_mode: false,
    quit_on_window_close: false,
    refresh_interval_minutes: 30,
    notification_mode: 'local',
    refresh_notifications_enabled: true,
    refresh_toast_auto_dismiss: true,
    article_share_count: 5,
    article_share_summary_limit: 240,
    web_image_fallback: true,
    remote_images: 'allow',
    media_cache_enabled: true,
    theme: params.mode,
    light_theme_id: params.themeId || 'default',
    dark_theme_id: params.themeId || 'default',
    article_view_mode: 'list',
    list_density: 'comfortable',
    list_thumbnail: 'right',
    masonry_image_mode: 'natural',
    animation: 'full',
    follow_system_reduce_motion: true,
    sidebar_collapsed: false,
    settings_sidebar_collapsed: false,
    settings_sidebar_width: 220,
    sidebar_width: 236,
    list_width: 370,
    reader_layout: 'drawer',
    reader_pinned: false,
    reader_open: params.scene === 'reader',
    selected_scope_id: params.scene === 'category' ? params.categoryId : '',
    selected_scope: initialScope,
    selected_article_id: params.scene === 'reader' ? params.articleId : '',
    scroll_anchors: {},
    reader_toolbar_pinned: ['favorite', 'translate', 'summary', 'chat', 'share'],
    settings_open_mode: 'fullscreen',
    reader_open_mode: 'summary',
    reader_auto_read: true,
    reader_font_family: 'theme',
    reader_font_size: 16,
    reader_line_height: 1.75,
    reader_width: 720,
    reader_image_wheel: 'zoom',
    reader_image_backdrop_close: true,
    reader_code_theme: 'follow-app',
    chat_code_theme: 'follow-app',
    chat_file_preview_code_theme: 'follow-app',
    chat_toolbar_pinned: ['files'],
    chat_show_model_provider: false,
    chat_generative_ui_enabled: true,
    chat_default_workspace_dir: '~/Documents/Fealdhord',
    chat_files_panel_width: 320,
    chat_model_id: 'demo-gpt-5',
    chat_approval_mode: 'ask',
    chat_approval_presentation: 'inline',
    chat_busy_send_mode: 'queue',
    chat_max_retries: 2,
    chat_max_model_rounds: 200,
    chat_max_tool_calls: 300,
    reader_outline: 'auto',
    reader_translation_display: 'bilingual',
    list_show_translated: true,
    selection_toolbar_enabled: true,
    inline_chat_mode: 'floating',
    inline_chat_floating_width: 440,
    inline_chat_floating_height: 620,
    inline_chat_docked_width: 420,
    log_retention_days: 14,
    log_dir: '~/Library/Application Support/Fealdhord/logs',
    auto_read_enabled: false,
    auto_read_days: 14,
    auto_read_basis: 'fetched_at',
    auto_read_skip_favorites: true,
    custom_highlight_colors: ['#fef08a', '#bbf7d0', '#bfdbfe'],
    highlight_hover_note_enabled: true,
    article_copy_format: 'markdown',
    chat_copy_format: 'markdown',
    clipboard_watch_enabled: false,
    window_translucent_material: true,
    default_theme_radius: 'default',
    default_theme_accent: 'default',
    default_theme_surface: 'default',
    default_theme_nav_style: 'default',
    default_theme_density: 'default',
    default_startup_scope: 'today',
    today_style: params.todayStyle,
    today_hidden_modules: [],
    today_briefing_refresh_hours: 2,
    today_excluded_categories: [],
    today_excluded_feeds: [],
  }
}

export const DEMO_CATEGORIES = [
  { id: 'cat-arch', name: '工程与架构', color: '#2563eb', icon: 'cpu', unread_count: 6, feed_count: 2 },
  { id: 'cat-design', name: '设计与排版', color: '#a94434', icon: 'palette', unread_count: 4, feed_count: 2 },
  { id: 'cat-ai', name: 'AI 与端侧智能', color: '#7c3aed', icon: 'sparkles', unread_count: 5, feed_count: 2 },
]

export const DEMO_FEEDS: Array<{
  id: string
  title: string
  url: string
  site_url: string
  description: string
  system_kind?: string
  revision: number
  archived: boolean
  last_error: string
  auto_read_skip_favorites: boolean
  category_ids: string[]
}> = [
  {
    id: 'feed-go-weekly',
    title: 'Go Architecture Notes',
    url: 'https://go-arch.example/rss.xml',
    site_url: 'https://go-arch.example',
    description: '深入探讨 Go 并发、SQLite 存储与跨平台桌面工程实践。',
    revision: 1,
    archived: false,
    last_error: '',
    auto_read_skip_favorites: true,
    category_ids: ['cat-arch'],
  },
  {
    id: 'feed-local-first',
    title: 'Local-First Software',
    url: 'https://localfirst.example/feed.xml',
    site_url: 'https://localfirst.example',
    description: '本地优先架构、离线检索与同步引擎前沿文章。',
    revision: 1,
    archived: false,
    last_error: '',
    auto_read_skip_favorites: true,
    category_ids: ['cat-arch'],
  },
  {
    id: 'feed-type',
    title: 'Typography & Grid',
    url: 'https://typegrid.example/rss',
    site_url: 'https://typegrid.example',
    description: '现代数字刊物、字体排版与多主题设计令牌研究。',
    revision: 1,
    archived: false,
    last_error: '',
    auto_read_skip_favorites: true,
    category_ids: ['cat-design'],
  },
  {
    id: 'feed-paper',
    title: '东方造物与纸墨',
    url: 'https://paper-ink.example/atom.xml',
    site_url: 'https://paper-ink.example',
    description: '克制的界面美学、留白比例与阅读体验随笔。',
    revision: 1,
    archived: false,
    last_error: '',
    auto_read_skip_favorites: true,
    category_ids: ['cat-design'],
  },
  {
    id: 'feed-ai-eng',
    title: 'Agentic Systems Review',
    url: 'https://agentic.example/feed',
    site_url: 'https://agentic.example',
    description: '工具审批、MCP 协议与离线生成式 UI 工程实践。',
    revision: 1,
    archived: false,
    last_error: '',
    auto_read_skip_favorites: true,
    category_ids: ['cat-ai'],
  },
  {
    id: 'feed-read-later',
    title: '稍后读',
    url: 'fealdhord://read-later',
    site_url: '',
    description: '手动保存的待读网页链接。',
    system_kind: 'read_later',
    revision: 1,
    archived: false,
    last_error: '',
    auto_read_skip_favorites: true,
    category_ids: [],
  },
]

export interface DemoArticleRecord {
  id: string
  feed_id: string
  feed_title: string
  category_id: string
  category_name: string
  category_color: string
  title: string
  translated_title: string
  url: string
  author: string
  summary: string
  translated_summary: string
  sort_at_sec: number
  is_read: boolean
  is_favorite: boolean
  read_minutes: number
  score: number
  score_reason: string
  html: string
  text: string
  translated_html: string
}

export function createInitialDemoArticles(): DemoArticleRecord[] {
  return [
    {
      id: 'demo-art-1',
      feed_id: 'feed-local-first',
      feed_title: 'Local-First Software',
      category_id: 'cat-arch',
      category_name: '工程与架构',
      category_color: '#2563eb',
      title: 'Local-First Reading Engines: SQLite FTS5, WAL Mode, and Zero-Latency Search',
      translated_title: '本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索',
      url: 'https://localfirst.example/articles/sqlite-fts5',
      author: 'Lin Chen',
      summary: '在离线桌面客户端中结合 SQLite WAL 模式、FTS5 分词与增量索引，实现十万篇文章毫秒级检索与零阻塞刷新。',
      translated_summary: '在离线桌面客户端中结合 SQLite WAL 模式、FTS5 分词与增量索引，实现十万篇文章毫秒级检索与零阻塞刷新。',
      sort_at_sec: nowSec - 1800,
      is_read: false,
      is_favorite: true,
      read_minutes: 6,
      score: 9.5,
      score_reason: '信息增量高：给出可直接落地的 FTS5 触发器、读写并发策略与实测延迟数据。',
      html: `
        <p>本地优先（Local-First）软件的核心体验在于<strong>零等待交互</strong>：无论是切换订阅源、按关键词检索三年前的历史文章，还是在断网航班上阅读并批注长文，所有操作都直接命中本地 SQLite 数据库。</p>
        <h2>为什么选择 WAL + FTS5 组合</h2>
        <p>在传统的 RSS 客户端中，后台抓取线程写入新文章时往往会锁住整个数据库，导致前台翻页卡顿。启用 <code>PRAGMA journal_mode=WAL</code> 后，读事务与单写事务完全并发，主界面的文章列表查询可以稳定保持在 2ms 以内。</p>
        <pre><code class="language-sql">CREATE VIRTUAL TABLE articles_fts USING fts5(
  title, summary, content,
  tokenize = 'unicode61 remove_diacritics 2'
);</code></pre>
        <h2>双锚点高亮与离线资源托管</h2>
        <p>为了确保译文更新或版式切换后批注不丢失，推荐采用 W3C <code>TextQuoteSelector</code> 与 <code>TextPositionSelector</code> 双锚点定位，将高亮稳固附着在原文与译文段落两侧。</p>
        <blockquote>好的阅读工具应当像一本装帧精良的纸质书：翻开即读，安静克制，数据永远掌握在读者自己手中。</blockquote>
      `,
      text: '本地优先软件的核心体验在于零等待交互。启用 WAL 模式后读写完全并发，结合 FTS5 与 W3C 双锚点高亮实现毫秒级检索与稳固批注。',
      translated_html: `
        <p>本地优先软件的核心体验在于零等待交互：所有文章、全文索引与高亮批注均保存在本地 SQLite 数据库中。</p>
      `,
    },
    {
      id: 'demo-art-2',
      feed_id: 'feed-type',
      feed_title: 'Typography & Grid',
      category_id: 'cat-design',
      category_name: '设计与排版',
      category_color: '#a94434',
      title: 'Multi-Theme Design Tokens: Balancing Contrast Across 18 Aesthetic Systems',
      translated_title: '多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性',
      url: 'https://typegrid.example/articles/design-tokens',
      author: 'Sora Takahashi',
      summary: '从素笺宣纸、电子墨水到新粗野主义，拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。',
      translated_summary: '从素笺宣纸、电子墨水到新粗野主义，拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。',
      sort_at_sec: nowSec - 5400,
      is_read: false,
      is_favorite: false,
      read_minutes: 5,
      score: 9.2,
      score_reason: '系统梳理了多风格主题中语义令牌、表面层次与对比度自动校验的工程规范。',
      html: `
        <p>真正有辨识度的主题体系，远不止替换几个强调色，而是通过<strong>表面层次、圆角、描边宽度、阴影质感与排版字体</strong>共同塑造出完整的空间氛围。</p>
        <h2>隔离预览与离线资产安全</h2>
        <p>主题包内的字体与纸张纹理通过本地离线路由托管，禁止外部网络请求，确保换肤过程毫秒级响应且零隐私泄露。</p>
      `,
      text: '真正有辨识度的主题体系通过表面层次、圆角、描边、阴影与字体共同塑造阅读空间氛围。',
      translated_html: '',
    },
    {
      id: 'demo-art-3',
      feed_id: 'feed-ai-eng',
      feed_title: 'Agentic Systems Review',
      category_id: 'cat-ai',
      category_name: 'AI 与端侧智能',
      category_color: '#7c3aed',
      title: 'Offline Generative UI & Tool Approval Boundaries in Personal Knowledge Tools',
      translated_title: '个人知识工具中的离线生成式 UI 与工具权限审批边界',
      url: 'https://agentic.example/articles/generative-ui',
      author: 'Maya Patel',
      summary: '探讨如何在桌面端结合 OpenUI 离线组件库、五维精选评估与按工具审批机制，让 AI 助手既强大又可控。',
      translated_summary: '探讨如何在桌面端结合 OpenUI 离线组件库、五维精选评估与按工具审批机制，让 AI 助手既强大又可控。',
      sort_at_sec: nowSec - 9200,
      is_read: false,
      is_favorite: true,
      read_minutes: 7,
      score: 9.3,
      score_reason: '清晰划分只读检索、审批写入与本地沙箱动作边界，具备很强工程参考价值。',
      html: `
        <p>相比纯文本堆砌，离线生成式 UI 允许模型在本地安全渲染图表、对比矩阵、文章评分拆解与交互表单，让阅读总结一目了然。</p>
        <h2>审批边界与工作区文件</h2>
        <p>所有修改本地文件或执行命令的工具调用默认受审批卡片保护，产物则直接聚合在回复底部的「已编辑文件」与右侧工作区文件面板中。</p>
      `,
      text: '离线生成式 UI 允许模型在本地安全渲染图表、对比矩阵、文章评分拆解与交互表单。',
      translated_html: '',
    },
    {
      id: 'demo-art-4',
      feed_id: 'feed-go-weekly',
      feed_title: 'Go Architecture Notes',
      category_id: 'cat-arch',
      category_name: '工程与架构',
      category_color: '#2563eb',
      title: 'Wails v3 桌面工程实践：原生窗口材质、跨平台打包与三渠道更新',
      translated_title: 'Wails v3 桌面工程实践：原生窗口材质、跨平台打包与三渠道更新',
      url: 'https://go-arch.example/articles/wails-v3-release',
      author: '周明',
      summary: '结合 GitHub Releases 与 Vercel 静态清单实现无 IP 限流的三渠道检查更新与 SHA-256 完整性校验。',
      translated_summary: '结合 GitHub Releases 与 Vercel 静态清单实现无 IP 限流的三渠道检查更新与 SHA-256 完整性校验。',
      sort_at_sec: nowSec - 14400,
      is_read: false,
      is_favorite: false,
      read_minutes: 8,
      score: 8.9,
      score_reason: '覆盖 macOS/Windows/Linux 多格式分发与无证书原地替换策略，实操性强。',
      html: `
        <p>通过将轻量更新清单 JSON 托管在边缘 CDN，并将大体积安装包保留在 GitHub Releases，可以以极低成本支撑全球桌面客户端的稳定更新。</p>
      `,
      text: '结合 GitHub Releases 与 Vercel 静态清单实现三渠道检查更新与 SHA-256 校验。',
      translated_html: '',
    },
    {
      id: 'demo-art-5',
      feed_id: 'feed-paper',
      feed_title: '东方造物与纸墨',
      category_id: 'cat-design',
      category_name: '设计与排版',
      category_color: '#a94434',
      title: '低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏',
      translated_title: '低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏',
      url: 'https://paper-ink.example/articles/rhythm',
      author: '沈砚',
      summary: '42 天未更新的独立随笔站回归，讨论行高、字距与自然光下的低疲劳屏幕阅读。',
      translated_summary: '42 天未更新的独立随笔站回归，讨论行高、字距与自然光下的低疲劳屏幕阅读。',
      sort_at_sec: nowSec - 21600,
      is_read: true,
      is_favorite: false,
      read_minutes: 4,
      score: 8.8,
      score_reason: '难得的低频高质量原创随笔，视角独特。',
      html: `<p>克制的留白不是浪费空间，而是给读者留出思考和呼吸的停顿。</p>`,
      text: '克制的留白不是浪费空间，而是给读者留出思考和呼吸的停顿。',
      translated_html: '',
    },
    {
      id: 'demo-art-6',
      feed_id: 'feed-read-later',
      feed_title: '稍后读',
      category_id: '',
      category_name: '',
      category_color: '',
      title: 'Understanding Content-Security-Policy and Offline Sandboxes in Desktop WebViews',
      translated_title: '理解桌面 WebView 中的内容安全策略与离线沙箱',
      url: 'https://security.example/webview-csp',
      author: 'Alex Wu',
      summary: '收藏自剪贴板的深度技术文章，系统讲解桌面端 WebView 的脚本隔离与安全边界。',
      translated_summary: '收藏自剪贴板的深度技术文章，系统讲解桌面端 WebView 的脚本隔离与安全边界。',
      sort_at_sec: nowSec - 32000,
      is_read: false,
      is_favorite: false,
      read_minutes: 9,
      score: 8.6,
      score_reason: '安全实践全面，适合作为稍后读深度精读。',
      html: `<p>在桌面 WebView 应用中，严格限制外部脚本与资源加载能显著降低 XSS 与数据泄露风险。</p>`,
      text: '在桌面 WebView 应用中，严格限制外部脚本与资源加载能显著降低安全风险。',
      translated_html: '',
    },
  ]
}

export const DEMO_HIGHLIGHTS = [
  {
    id: 'hl-1',
    article_id: 'demo-art-1',
    article_title: '本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索',
    feed_title: 'Local-First Software',
    quote: '启用 PRAGMA journal_mode=WAL 后，读事务与单写事务完全并发',
    note: '折栈的数据库底座正是基于此实现零阻塞阅读与刷新。',
    color: '#fef08a',
    side: 'original',
    prefix: '',
    suffix: '',
    start_offset: 0,
    end_offset: 36,
    created_at: nowIso,
    updated_at: nowIso,
    updated_at_sec: nowSec - 1200,
  },
]

export const DEMO_CONVERSATIONS = [
  {
    id: 'conv-demo-1',
    title: '本周高分技术文章五维精选总结',
    pinned: true,
    createdAt: nowMs - 3600_000,
    updatedAt: nowMs - 600_000,
  },
  {
    id: 'conv-demo-2',
    title: '帮我设计一套低对比度护眼阅读主题',
    pinned: false,
    createdAt: nowMs - 86400_000,
    updatedAt: nowMs - 43200_000,
  },
]

export const DEMO_MESSAGES: Record<string, unknown[]> = {
  'conv-demo-1': [
    {
      id: 'msg-1',
      role: 'user',
      text: '帮我汇总今天评分最高的三篇文章，并拆解五维精选亮点。',
      status: 'completed',
      errorCode: '',
      modelName: 'GPT-5',
      createdAt: nowMs - 1200_000,
    },
    {
      id: 'msg-2',
      role: 'assistant',
      text: `已为你检索今日订阅库中的高分文章，并结合五维精选评估生成如下概览：

\`\`\`openui
root = Stack([briefing, scores], "vertical", "md")
briefing = BriefingCard(
  "今日核心阅读简报",
  "${todayKey}",
  "覆盖工程架构、设计系统与端侧 AI 共 3 篇高分精选，平均评分 9.3 分。",
  [
    "本地优先 SQLite WAL + FTS5 实现 2ms 级全文检索与零阻塞刷新",
    "18 套美学流派主题通过统一语义令牌与对比度校验保持一致可读性",
    "离线生成式 UI 与按工具权限审批让个人知识助手兼具交互力与安全性"
  ],
  [
    {label: "高分精选", value: "3 篇"},
    {label: "平均评分", value: "9.3"},
    {label: "低频宝藏源", value: "1 篇"}
  ]
)
scores = ScoreBreakdown(
  "《本地优先阅读引擎》五维精选评估",
  9.5,
  10,
  "recommended",
  "信息增量高：给出可直接落地的 FTS5 触发器、WAL 读写并发策略与实测延迟数据。",
  [
    {label: "深度与洞见", score: 9.6, max: 10},
    {label: "信息增量", score: 9.5, max: 10},
    {label: "实用价值", score: 9.4, max: 10},
    {label: "表达清晰度", score: 9.3, max: 10},
    {label: "长期复读率", score: 9.2, max: 10}
  ]
)
\`\`\`

需要我继续展开其中任意一篇的批注提纲，或按主题生成 Markdown 日报吗？`,
      status: 'completed',
      errorCode: '',
      modelName: 'GPT-5',
      createdAt: nowMs - 1150_000,
      details: {
        durationMs: 2480,
        rounds: 2,
        reasoningEffort: 'medium',
        thinking: '1. 调用 library.query 检索今日高分文章（命中 3 篇）。\n2. 调用 article_ai.get_featured_assessment 读取五维评分并组装离线 OpenUI 卡片。',
      },
      tools: [
        { id: 't1', name: 'article.list', status: 'succeeded', summary: '读取今日文章列表（命中 6 篇）' },
        { id: 't2', name: 'article_ai.get_featured_assessment', status: 'succeeded', summary: '读取精选评分（3 篇）' },
      ],
    },
  ],
  'conv-demo-2': [
    {
      id: 'msg-3',
      role: 'user',
      text: '我想微调一套适合夜间长文阅读的温润暖纸主题。',
      status: 'completed',
      errorCode: '',
      modelName: 'GPT-5',
      createdAt: nowMs - 43200_000,
    },
    {
      id: 'msg-4',
      role: 'assistant',
      text: '推荐先从内置的 **「素笺（深色）」** 或 **「纸境（深色）」** 起步，也可以在「设置 → 外观与主题」中点击任意主题的预览按钮实时对比所有页面效果。',
      status: 'completed',
      errorCode: '',
      modelName: 'GPT-5',
      createdAt: nowMs - 43150_000,
    },
  ],
}

export const DEMO_TODAY_DATE_KEY = todayKey
