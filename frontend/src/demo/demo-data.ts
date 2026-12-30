import type { Preferences } from '../../bindings/github.com/coolerks/Fealdhord/internal/settings/models'
import { formatDateKey } from '../features/today/today-types'
import { readDemoParams } from './mode'

const nowMs = Date.now()
const nowSec = Math.floor(nowMs / 1000)
const nowIso = new Date(nowMs).toISOString()
const todayKey = formatDateKey(new Date(nowMs))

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
    notification_mode: 'toast',
    system_notification_mode: 'background',
    bell_badge_mode: 'count',
    ai_completion_notifications_enabled: true,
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
    article_view_mode: 'masonry',
    list_density: 'comfortable',
    list_thumbnail: 'right',
    masonry_image_mode: 'cropped',
    animation: 'full',
    follow_system_reduce_motion: true,
    sidebar_collapsed: false,
    settings_sidebar_collapsed: false,
    settings_sidebar_width: 220,
    sidebar_width: 236,
    list_width: 370,
    reader_layout: 'fill',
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
    chat_approval_presentation: 'composer',
    chat_busy_send_mode: 'queue',
    chat_max_retries: 2,
    chat_max_model_rounds: 200,
    chat_max_tool_calls: 300,
    reader_outline: 'ticks',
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
    command_palette_show_tabs: true,
    search_jump_to_match: true,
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
    onboarding_completed: true,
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
  cover: { url: string; width: number; height: number; alt: string }
  html: string
  text: string
  translated_html: string
}

function makeCoverSvg(bg1: string, bg2: string, accent: string, tag: string, caption: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="650" cy="95" r="170" fill="${accent}" fill-opacity="0.16"/><circle cx="150" cy="390" r="140" fill="${accent}" fill-opacity="0.12"/><rect x="52" y="52" width="128" height="32" rx="16" fill="${accent}" fill-opacity="0.22"/><text x="116" y="73" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="600" fill="${accent}">${tag}</text><text x="52" y="340" font-family="system-ui,-apple-system,sans-serif" font-size="30" font-weight="700" fill="#111827" fill-opacity="0.88">${caption}</text><rect x="52" y="368" width="96" height="5" rx="2.5" fill="${accent}"/></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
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
      cover: {
        url: makeCoverSvg('#eff6ff', '#dbeafe', '#2563eb', 'LOCAL-FIRST', 'SQLite WAL + FTS5'),
        width: 800,
        height: 450,
        alt: 'SQLite WAL 与 FTS5 架构封面',
      },
      html: `
        <p>本地优先（Local-First）软件的核心体验在于<strong>零等待交互</strong>：无论是切换订阅源、按关键词检索三年前的历史文章，还是在断网航班上阅读并批注长文，所有操作都直接命中本地 SQLite 数据库。</p>
        <h2>为什么选择 WAL + FTS5 组合</h2>
        <p>在传统的 RSS 客户端中，后台抓取线程写入新文章时往往会锁住整个数据库，导致前台翻页卡顿。启用 <code>PRAGMA journal_mode=WAL</code> 后，读事务与单写事务完全并发，主界面的文章列表查询可以稳定保持在 2ms 以内。</p>
        <pre><code class="language-sql">CREATE VIRTUAL TABLE articles_fts USING fts5(
  title, summary, content,
  tokenize = 'unicode61 remove_diacritics 2'
);</code></pre>
        <h2>增量索引与零阻塞写入管线</h2>
        <p>在订阅刷新高峰期，单次可能拉取上百篇新文章。通过将抓取解析与数据库写入拆分为有界批量事务（每批 32 篇提交一次），同时将 FTS5 触发器与封面元数据更新放在后台队列中执行，可以彻底消除 UI 主线程掉帧。</p>
        <h3>中文与多语种分词兼容</h3>
        <p>对于中英文混排的技术博客，除了内置的 <code>unicode61</code> 分词器，还可以配合三元组（trigram）索引回退策略，确保检索「双锚点」或「WAL 并发」这类短语时兼具高召回与低延迟。</p>
        <h2>双锚点高亮与离线资源托管</h2>
        <p>为了确保译文更新或版式切换后批注不丢失，推荐采用 W3C <code>TextQuoteSelector</code> 与 <code>TextPositionSelector</code> 双锚点定位，将高亮稳固附着在原文与译文段落两侧。</p>
        <h2>多语种流式翻译与段落对齐</h2>
        <p>翻译引擎按语义段落拆分 DOM 树，在不破坏行内代码、数学公式与超链接的前提下逐段流式返回译文，并把结果持久化到本地缓存表，二次打开同一篇文章时实现瞬时双语对照。</p>
        <h2>性能基准与内存占用实测</h2>
        <p>在十万篇文章样本库下，冷启动加载首屏耗时低于 120ms，全文检索 P99 延迟为 4.8ms，常驻内存稳定在 95MB 左右。</p>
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
      cover: {
        url: makeCoverSvg('#fff7ed', '#ffedd5', '#a94434', 'DESIGN TOKENS', '18 套美学流派主题'),
        width: 800,
        height: 450,
        alt: '多主题设计令牌封面',
      },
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
      cover: {
        url: makeCoverSvg('#f5f3ff', '#ede9fe', '#7c3aed', 'GENERATIVE UI', '离线 OpenUI 与审批边界'),
        width: 800,
        height: 450,
        alt: '离线生成式 UI 封面',
      },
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
      cover: {
        url: makeCoverSvg('#ecfeff', '#cffafe', '#0284c7', 'WAILS V3', '跨平台桌面打包与更新'),
        width: 800,
        height: 450,
        alt: 'Wails v3 桌面工程实践封面',
      },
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
      cover: {
        url: makeCoverSvg('#fafaf9', '#f5f5f4', '#78716c', 'RARE GEM', '宣纸花笺与屏幕留白'),
        width: 800,
        height: 450,
        alt: '东方造物与纸墨封面',
      },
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
      cover: {
        url: makeCoverSvg('#ecfdf5', '#d1fae5', '#059669', 'SECURITY', 'WebView CSP 与离线沙箱'),
        width: 800,
        height: 450,
        alt: '桌面 WebView 安全策略封面',
      },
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
      text: '帮我生成今天的订阅深度简报，并用离线生成式 UI 展示五维评分、图表、对比矩阵、时间线和偏好定制表单。',
      status: 'completed',
      errorCode: '',
      modelName: 'GPT-5',
      createdAt: nowMs - 1200_000,
    },
    {
      id: 'msg-2',
      role: 'assistant',
      text: `已为你检索今日订阅库中的 6 篇内容，并调用离线 **OpenUI** 引擎编排了完整的可交互知识工作台（支持在下方 5 个标签页中切换体验全部内置生成式 UI 组件）：

\`\`\`openui
root = Stack([briefing, kpiRow, editorCallout, showcaseTabs], "vertical", "md")

briefing = BriefingCard(
  "今日订阅深度简报 · 折栈 AI 编辑部",
  "${todayKey}",
  "覆盖工程架构、设计系统与端侧 AI 共 6 篇文章，其中 3 篇入选高分精选，平均评分 9.3 分。",
  [
    "本地优先 SQLite WAL + FTS5 实现 2ms 级全文检索与零阻塞刷新",
    "18 套美学流派主题通过统一语义令牌与对比度校验保持一致可读性",
    "离线生成式 UI 与按工具权限审批让个人知识助手兼具交互力与安全性"
  ],
  [
    {label: "高分精选", value: "3 篇"},
    {label: "平均评分", value: "9.3"},
    {label: "专注阅读", value: "38 分钟"},
    {label: "低频宝藏源", value: "1 篇"}
  ]
)

kpiRow = StatsRow([
  {label: "今日收录", value: 6, unit: "篇", icon: "book-open", delta: "+20%"},
  {label: "精选命中率", value: "50%", icon: "sparkles", delta: "+12%"},
  {label: "连续阅读", value: 7, unit: "天", icon: "flame", delta: "新纪录"},
  {label: "工具审批", value: "100%", icon: "shield-check", delta: "可控"}
])

editorCallout = Callout(
  "所有图表、领域卡片与表单均在本地离线渲染",
  "你可以点击下方标签页浏览折栈内置的领域卡、8 类 Recharts 图表、对比矩阵、流程结构与双向绑定表单，点击任意文章卡片可直接跳转阅读器。",
  "tip",
  "sparkles"
)

showcaseTabs = Tabs([tabDomain, tabCharts, tabCompare, tabStructure, tabForm], "domain")

tabDomain = TabItem(
  "domain",
  "领域卡片",
  [domainTopGrid, articleList, digestAndCluster, paceAndGem, highlightAndFile, feedSection],
  "layers",
  "15 组件"
)

domainTopGrid = Grid([scoreCard, kpiMetricGrid], 2, "md")

scoreCard = ScoreBreakdown(
  "《本地优先阅读引擎》五维精选评估",
  9.5,
  10,
  "recommended",
  "信息增量高：给出可直接落地的 FTS5 触发器、WAL 读写并发策略与实测延迟数据。",
  [
    {label: "深度与洞见", score: 9.6, max: 10, reason: "直击离线读写并发核心"},
    {label: "信息增量", score: 9.5, max: 10, reason: "附带完整 SQL 与实测基准"},
    {label: "实用价值", score: 9.4, max: 10, reason: "可直接落地桌面端项目"},
    {label: "表达清晰度", score: 9.3, max: 10, reason: "结构紧凑、代码示例清晰"},
    {label: "长期复读率", score: 9.2, max: 10, reason: "适合作为架构参考手册"}
  ]
)

kpiMetricGrid = Stack([metricLatency, metricThemes], "vertical", "sm")
metricLatency = MetricCard("FTS5 检索 P99", "4.8", "ms", "-62%", "positive", "十万篇文章样本库实测", "zap")
metricThemes = MetricCard("内置美学主题", 18, "套", "双模式", "neutral", "浅/深色独立绑定与实时预览", "palette")

articleList = ArticleList(
  "今日高分精选文章",
  [artCard1, artCard2, artCard3],
  "点击任意卡片即可在折栈阅读器中直接打开",
  "star"
)
artCard1 = ArticleCard("本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索", "demo-art-1", "Local-First Software", "${todayKey}", "结合 WAL 模式、FTS5 分词与增量索引实现十万篇文章毫秒级检索。", 9.5, "https://localfirst.example/articles/sqlite-fts5", true, true, ["SQLite", "架构", "精选"])
artCard2 = ArticleCard("多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性", "demo-art-2", "Typography & Grid", "${todayKey}", "拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。", 9.2, "https://typegrid.example/articles/design-tokens", false, true, ["设计系统", "主题"])
artCard3 = ArticleCard("个人知识工具中的离线生成式 UI 与工具权限审批边界", "demo-art-3", "Agentic Systems Review", "${todayKey}", "结合 OpenUI 离线组件库、五维精选评估与按工具审批机制。", 9.3, "https://agentic.example/articles/generative-ui", true, true, ["AI", "OpenUI"])

digestAndCluster = Grid([dailyDigest, topicCluster], 2, "md")
dailyDigest = DailyDigestCard(
  "${todayKey}",
  "今日阅读重心集中在本地优先数据库引擎、多流派主题令牌与端侧 AI 交互范式，整体信息密度显著高于近 7 日均值。",
  ["SQLite WAL 消除后台刷新阻塞", "18 套主题共享统一对比度约束", "生成式 UI 让 AI 回复结构化可读"],
  ["本地优先", "设计令牌", "生成式 UI"],
  "基于今日简报生成一份本周技术复盘提纲"
)
topicCluster = TopicClusterCard(
  "桌面端本地优先工程实践",
  "两篇跨源文章共同指向同一个趋势：将核心索引、离线预览与配置留在本地，仅在边缘 CDN 托管轻量清单。",
  [
    {title: "本地优先阅读引擎：SQLite FTS5 与 WAL", articleId: "demo-art-1", feedName: "Local-First Software"},
    {title: "Wails v3 桌面工程实践：跨平台打包与三渠道更新", articleId: "demo-art-4", feedName: "Go Architecture Notes"}
  ]
)

paceAndGem = Grid([readingPace, gemAndMemory], 2, "md")
readingPace = ReadingPaceCard(
  1,
  6,
  38,
  7,
  [
    {label: "一", minutes: 24, active: true},
    {label: "二", minutes: 35, active: true},
    {label: "三", minutes: 28, active: true},
    {label: "四", minutes: 42, active: true},
    {label: "五", minutes: 31, active: true},
    {label: "六", minutes: 19, active: true},
    {label: "日", minutes: 38, active: true}
  ]
)
gemAndMemory = Stack([rareGem, onThisDay], "vertical", "sm")
rareGem = RareGemCard("低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏", "东方造物与纸墨", "时隔 42 天恢复更新", "demo-art-5", "讨论行高、字距与自然光下的低疲劳屏幕阅读。")
onThisDay = OnThisDayCard("历史上的今天", [{periodLabel: "1 年前", title: "为什么极简阅读器需要克制的排版留白", articleId: "demo-art-5", feedName: "东方造物与纸墨", quote: "克制的留白是给读者留出思考的停顿。"}])

highlightAndFile = Grid([highlightCard, workspaceFile], 2, "md")
highlightCard = HighlightCard(
  "启用 PRAGMA journal_mode=WAL 后，读事务与单写事务完全并发",
  "折栈的数据库底座正是基于此实现零阻塞阅读与刷新。",
  "本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索",
  "demo-art-1",
  "yellow",
  "${todayKey}"
)
workspaceFile = WorkspaceFileCard("briefings/${todayKey}-digest.md", "今日订阅简报.md", "AI 自动归档的 Markdown 简报草稿", "Markdown")

feedSection = Stack([feedCard, subscribeList], "vertical", "sm")
feedCard = FeedCard("Local-First Software", "feed-local-first", "工程与架构", "专注离线优先架构、CRDT 与桌面端存储引擎的独立技术刊物。", 3, "cpu")
subscribeList = FeedSubscribeList(
  "推荐拓展订阅源",
  [
    FeedSubscribeCard("Ink & Switch Research", "https://www.inkandswitch.com/index.xml", "本地优先软件实验室的深度研究长文", "工程与架构", "月更", "高质量"),
    FeedSubscribeCard("Typography Notes", "https://typography.example/rss.xml", "关注中西文混排、网格系统与阅读体验", "设计与排版", "周更", "精选")
  ],
  "点击右侧 + 号即可直接打开折栈「添加订阅」弹窗",
  "rss",
  "grid"
)

tabCharts = TabItem(
  "charts",
  "8 类数据图表",
  [chartsGrid1, chartsGrid2, chartsGrid3, chartsGrid4],
  "bar-chart-3",
  "8 图表"
)

chartsGrid1 = Grid([areaChart, barChart], 2, "md")
areaChart = AreaChart(
  [
    {day: "周一", minutes: 24, articles: 4},
    {day: "周二", minutes: 35, articles: 6},
    {day: "周三", minutes: 28, articles: 5},
    {day: "周四", minutes: 42, articles: 7},
    {day: "周五", minutes: 31, articles: 5},
    {day: "周六", minutes: 19, articles: 3},
    {day: "周日", minutes: 38, articles: 6}
  ],
  "day",
  [{key: "minutes", label: "阅读时长(分)", color: "#2563eb"}],
  "近 7 日专注阅读趋势（AreaChart）",
  "累计 217 分钟，连续打卡 7 天",
  {icon: "trending-up", height: 210}
)
barChart = BarChart(
  [
    {cat: "工程架构", count: 14, featured: 6},
    {cat: "设计排版", count: 9, featured: 4},
    {cat: "端侧 AI", count: 12, featured: 5}
  ],
  "cat",
  [
    {key: "count", label: "总收录", color: "#94a3b8"},
    {key: "featured", label: "高分精选", color: "#7c3aed"}
  ],
  "分类收录与精选对比（BarChart）",
  "按近 7 日文章统计",
  {icon: "bar-chart-3", showLegend: true, height: 210}
)

chartsGrid2 = Grid([lineChart, pieChart], 2, "md")
lineChart = LineChart(
  [
    {week: "第 1 周", score: 8.4},
    {week: "第 2 周", score: 8.7},
    {week: "第 3 周", score: 9.0},
    {week: "第 4 周", score: 9.3}
  ],
  "week",
  [{key: "score", label: "精选均分", color: "#059669"}],
  "订阅信噪比演进（LineChart）",
  "启用五维筛选后持续提升",
  {icon: "activity", showDots: true, height: 210}
)
pieChart = PieChart(
  [
    {name: "工程与架构", value: 42, color: "#2563eb"},
    {name: "AI 与端侧智能", value: 33, color: "#7c3aed"},
    {name: "设计与排版", value: 25, color: "#a94434"}
  ],
  "本周阅读领域占比（PieChart）",
  "Donut 环图 + 中心指标",
  {icon: "pie-chart", donut: true, centerValue: "35 篇", centerLabel: "本周合计", showLegend: true, height: 210}
)

chartsGrid3 = Grid([radarChart, radialChart], 2, "md")
radarChart = RadarChart(
  [
    {dim: "深度", art1: 9.6, art2: 9.1},
    {dim: "增量", art1: 9.5, art2: 9.0},
    {dim: "实用", art1: 9.4, art2: 9.3},
    {dim: "清晰", art1: 9.3, art2: 9.5},
    {dim: "复读", art1: 9.2, art2: 8.9}
  ],
  "dim",
  [
    {key: "art1", label: "本地优先引擎", color: "#2563eb"},
    {key: "art2", label: "18 套主题令牌", color: "#a94434"}
  ],
  "五维精选能力雷达（RadarChart）",
  "对比今日 Top 2 精选",
  {icon: "compass", showLegend: true, height: 220}
)
radialChart = RadialBarChart(
  [
    {name: "每日阅读目标", value: 86, color: "#2563eb"},
    {name: "精选消化率", value: 75, color: "#7c3aed"},
    {name: "批注整理率", value: 64, color: "#059669"}
  ],
  "本周习惯完成度（RadialBarChart）",
  "环形进度仪表",
  {icon: "target", showLegend: true, height: 220}
)

chartsGrid4 = Grid([composedChart, scatterChart], 2, "md")
composedChart = ComposedChart(
  [
    {day: "周一", fetched: 18, avgScore: 8.5},
    {day: "周三", fetched: 24, avgScore: 8.9},
    {day: "周五", fetched: 21, avgScore: 9.1},
    {day: "周日", fetched: 15, avgScore: 9.3}
  ],
  "day",
  [
    {key: "fetched", label: "抓取量", type: "bar", color: "#93c5fd"},
    {key: "avgScore", label: "均分", type: "line", color: "#2563eb", rightAxis: true}
  ],
  "抓取量与内容均分联动（ComposedChart）",
  "柱状 + 折线双轴视图",
  {icon: "layers", showLegend: true, height: 210}
)
scatterChart = ScatterChart(
  [
    {
      name: "高分精选",
      color: "#7c3aed",
      points: [
        {x: 6, y: 9.5, z: 120, label: "SQLite FTS5"},
        {x: 5, y: 9.2, z: 100, label: "18 套主题"},
        {x: 7, y: 9.3, z: 110, label: "离线 OpenUI"}
      ]
    },
    {
      name: "常规阅读",
      color: "#0284c7",
      points: [
        {x: 8, y: 8.9, z: 80, label: "Wails v3"},
        {x: 4, y: 8.8, z: 75, label: "宣纸留白"}
      ]
    }
  ],
  "阅读耗时 × AI 评分象限（ScatterChart）",
  "识别高性价比精读文章",
  {xLabel: "耗时(分)", yLabel: "评分", icon: "sparkles", showLegend: true, height: 210}
)

tabCompare = TabItem(
  "compare",
  "对比与表格",
  [compareMatrix, articleTable, kvAndProgress, codeBlock],
  "table",
  "5 组件"
)

compareMatrix = ComparisonMatrix(
  "今日 Top 3 精选文章横向对比",
  [
    {id: "a1", name: "SQLite FTS5 引擎", badge: "9.5 分", recommended: true},
    {id: "a2", name: "18 套主题设计令牌", badge: "9.2 分"},
    {id: "a3", name: "离线生成式 UI 边界", badge: "9.3 分"}
  ],
  [
    {label: "预计阅读时长", values: {a1: "6 分钟", a2: "5 分钟", a3: "7 分钟"}},
    {label: "包含实操代码", values: {a1: true, a2: true, a3: false}},
    {label: "适合即时落地", values: {a1: "高（数据库层）", a2: "高（UI 主题层）", a3: "高（Agent 层）"}}
  ]
)

articleTable = DataTable(
  [
    {key: "title", label: "文章标题", sortable: true},
    {key: "category", label: "分类", sortable: true},
    {key: "score", label: "AI 评分", align: "right", sortable: true},
    {key: "minutes", label: "时长", align: "right", sortable: true}
  ],
  [
    {title: "本地优先阅读引擎：SQLite FTS5 与 WAL", category: "工程与架构", score: 9.5, minutes: "6 分钟"},
    {title: "个人知识工具中的离线生成式 UI", category: "AI 与端侧智能", score: 9.3, minutes: "7 分钟"},
    {title: "多主题设计令牌：18 套美学流派", category: "设计与排版", score: 9.2, minutes: "5 分钟"},
    {title: "Wails v3 桌面工程实践与三渠道更新", category: "工程与架构", score: 8.9, minutes: "8 分钟"},
    {title: "低频宝藏源上新：宣纸花笺与留白", category: "设计与排版", score: 8.8, minutes: "4 分钟"}
  ],
  "今日订阅库明细表（支持搜索与排序）",
  true,
  "没有匹配的文章"
)

kvAndProgress = Grid([kvCard, progressCard], 2, "md")
kvCard = Card([kvList], "当前知识库状态", "本地 SQLite 实时指标", "database", "在线")
kvList = KeyValueList([
  {label: "索引引擎", value: "SQLite FTS5 + WAL", icon: "cpu", copyable: true},
  {label: "当前主题", value: "18 套内置双模式主题", icon: "palette"},
  {label: "更新渠道", value: "Stable / Beta / Alpha", icon: "refresh-cw"}
], 1)

progressCard = Card([prog1, prog2], "今日消化进度", "按分类自动统计", "check-circle-2")
prog1 = ProgressBar("工程与架构", 4, 6, "67%")
prog2 = ProgressBar("设计与排版", 3, 4, "75%")

codeBlock = CodeSnippet(
  "PRAGMA journal_mode = WAL;\\nPRAGMA synchronous = NORMAL;\\nCREATE VIRTUAL TABLE articles_fts USING fts5(title, summary, content);",
  "sql",
  "SQLite 本地优先核心初始化片段"
)

tabStructure = TabItem(
  "structure",
  "流程与结构",
  [stepsCard, timelineCard, accordionBlock, collapsibleBlock, sepLine, miscRow, scrollDemo],
  "git-branch",
  "10 组件"
)

stepsCard = Card([pipelineSteps], "AI 每日简报生成流水线", "自动执行于本地任务队列", "workflow", "已完成")
pipelineSteps = Steps([
  {title: "增量抓取订阅源", description: "并行拉取 6 个订阅源并去重入库", status: "completed"},
  {title: "五维精选评估", description: "按深度、增量、实用、清晰与复读率打分", status: "completed"},
  {title: "生成离线 OpenUI 简报", description: "组装图表、领域卡片与交互表单", status: "current"},
  {title: "推送桌面通知", description: "按免打扰策略提醒高分上新", status: "pending"}
])

timelineCard = Card([feedTimeline], "今日订阅动态时间线", "按发布时间倒序", "clock")
feedTimeline = Timeline([
  {title: "Local-First Software 发布高分长文", time: "30 分钟前", description: "AI 评分 9.5 · 已自动标星推荐", icon: "star", tone: "primary"},
  {title: "Typography & Grid 更新设计令牌指南", time: "1.5 小时前", description: "AI 评分 9.2 · 归入设计与排版", icon: "palette", tone: "success"},
  {title: "东方造物与纸墨恢复更新", time: "6 小时前", description: "时隔 42 天回归 · 识别为低频宝藏源", icon: "sparkles", tone: "warning"}
])

accordionBlock = Accordion([
  AccordionItem("acc-1", "为什么折栈选择离线 OpenUI 而不是 iframe 网页卡片？", [MarkdownText("所有组件均直接复用折栈内置的 **shadcn/ui** 与主题令牌，零外部脚本依赖、毫秒级渲染，且能直接调用 \\\`@OpenArticle\\\`、\\\`@AddFeed\\\` 等本地动作。")], "架构优势", "shield-check"),
  AccordionItem("acc-2", "如何控制 AI 调用工具的权限边界？", [MarkdownText("只读检索默认放行；写入工作区文件或执行终端命令默认弹出审批卡片，支持按会话或按工具粒度精细授权。")], "安全审批", "lock")
], true, ["acc-1"])

collapsibleBlock = Collapsible("展开查看本地检索与翻译缓存说明", [MarkdownText("全文索引与双语段落译文均缓存在本地 SQLite 中，断网状态下依然可以零延迟回看原文、译文与高亮批注。")], "info", false)

sepLine = Separator("组件元素与滚动容器示例")

miscRow = Stack([
  Icon("sparkles", "md", "primary", "AI 精选"),
  Badge("本地优先", "default", "shield-check"),
  Badge("离线 OpenUI", "success", "cpu"),
  Badge("三渠道更新", "outline", "refresh-cw"),
  Button("直接打开 Top 1 文章", @OpenArticle("demo-art-1", "本地优先阅读引擎"), "default", "sm", "book-open"),
  Button("复制今日结论", @CopyText("本地优先 SQLite WAL + FTS5 实现毫秒级检索，配合 18 套主题与离线 OpenUI 打造安静克制的知识工作台。", "今日结论"), "outline", "sm", "copy")
], "horizontal", "sm", "center", "start", true)

scrollDemo = ScrollBox([emptyDemo], 180)
emptyDemo = EmptyState("暂无待审批的高危工具调用", "当前会话仅执行了只读文章检索与评分读取，所有本地文件均保持安全。", "check-circle-2", "向助手追问更多细节", "请展开讲讲 SQLite WAL 模式的并发写入细节")

tabForm = TabItem(
  "form",
  "交互表单",
  [prefForm],
  "sliders-horizontal",
  "12 控件"
)

$briefingTitle = "本周技术与设计精选"
$briefingTone = "editorial"
$briefingTopics = ["arch", "ai"]
$briefingLimit = 8
$briefingAutoPush = true
$briefingRating = 5
$briefingTags = ["SQLite", "OpenUI", "主题系统"]

prefForm = Form(
  "briefing_preferences",
  [fTitle, fMode, fTopics, fStyle, fSources, fLimit, fRating, fTags, fAutoPush, fNotes, fQuickActions],
  "定制下一期 AI 阅读简报",
  "修改下方任意控件后点击提交，折栈会把结构化偏好直接回传给 AI 助手",
  "sliders-horizontal",
  "按此配置生成简报",
  "请按照我提交的偏好配置生成下一期订阅简报",
  "重置默认"
)

fTitle = FormField("简报标题", TextInput("title", "输入自定义简报标题", "text", $briefingTitle, true, "type"), "将显示在简报卡片顶部与导出的 Markdown 中", true)
fMode = FormField("排版语气", SegmentedField("tone", [{value: "editorial", label: "报刊深度"}, {value: "concise", label: "极简速览"}, {value: "academic", label: "研究综述"}], $briefingTone))
fTopics = FormField("重点关注领域", SelectField("topics", [{value: "arch", label: "工程与架构", description: "数据库、桌面端与系统设计"}, {value: "design", label: "设计与排版", description: "字体、色彩与主题系统"}, {value: "ai", label: "AI 与端侧智能", description: "Agent、OpenUI 与 MCP"}], true, "搜索或选择领域", $briefingTopics))
fStyle = FormField("推送频率方案", RadioGroup("cadence", [{value: "daily", label: "每日晨报（08:30）", description: "汇总过去 24 小时高分精选"}, {value: "weekly", label: "每周深读（周日晚）", description: "跨源聚合本周趋势与低频宝藏源"}], "daily", "cards"))
fSources = FormField("包含内容类型", CheckboxGroup("includes", [{value: "featured", label: "五维高分精选"}, {value: "rare", label: "低频宝藏源上新"}, {value: "highlights", label: "历史批注回顾"}], ["featured", "rare"]))
fLimit = FormField("单期收录上限", SliderField("limit", 3, 20, 1, " 篇", $briefingLimit), "建议控制在 6–10 篇以保持高信噪比")
fRating = FormField("最低推荐星级", RatingField("minRating", 5, $briefingRating))
fTags = FormField("关键词标签", TagInput("tags", "输入关键词后回车添加", $briefingTags))
fAutoPush = FormField("自动提醒", SwitchField("autoPush", "生成完成后发送桌面通知", "遵循系统免打扰时段设置", $briefingAutoPush))
fNotes = FormField("补充关注方向", TextArea("notes", "例如：重点关注离线同步、性能基准测试与交互细节…", 3))
fQuickActions = Stack([
  Button("一键切为极简速览", @Set($briefingTone, "concise"), "secondary", "xs", "zap"),
  Button("恢复报刊深度", @Reset($briefingTone), "ghost", "xs", "rotate-ccw")
], "horizontal", "sm")
\`\`\`

你可以点击任意标签页体验完整交互，或直接在下方输入框继续追问。`,
      status: 'completed',
      errorCode: '',
      modelName: 'GPT-5',
      createdAt: nowMs - 1150_000,
      details: {
        durationMs: 2480,
        rounds: 2,
        reasoningEffort: 'medium',
        thinking: '1. 调用 library.query 检索今日 6 篇文章并筛选 Top 3 高分精选。\n2. 调用 article_ai.get_featured_assessment 读取五维评分与历史阅读趋势。\n3. 组装离线 OpenUI 卡片、8 类 Recharts 图表、对比矩阵、流程结构与交互表单。',
      },
      tools: [
        { id: 't1', name: 'article.list', status: 'succeeded', summary: '读取今日文章列表（命中 6 篇）' },
        { id: 't2', name: 'article_ai.get_featured_assessment', status: 'succeeded', summary: '读取五维精选评分（3 篇）' },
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
