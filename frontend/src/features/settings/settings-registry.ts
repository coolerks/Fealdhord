import type { useUI } from '@/i18n'
import { webMode } from '@/lib/access'
import type { SettingsTab } from '@/stores/workspace'
import { scoreSearchableItem } from '@/lib/fuzzy-search'
import type { MatchRange } from '@/lib/fuzzy-search'

export type SettingRegistryItem = {
  id: string
  tab: SettingsTab
  tabTitle: string
  groupLabel: string
  label: string
  /** 用于精准定位页面中的对应元素（优先匹配 data-setting-id，其次按可见文本匹配）。 */
  matchText?: string
  keywords: string[]
  isSection?: boolean
}

export function availableSetting(tab: SettingsTab) {
  return !webMode || !['backup','logs','about','skills','mcp','tool-permissions','notifications'].includes(tab)
}

export const SETTINGS_REGISTRY: SettingRegistryItem[] = [
  { id:'general:access',tab:'general',tabTitle:'通用',groupLabel:'常规',label:'安全与访问',keywords:['密码','锁定','登录','Host','Origin'] },
  { id: 'general:language', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '界面语言', keywords: ['语言', 'language', 'locale', 'i18n', '简体', '繁体'] },
  { id: 'tab:general', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '通用设置', keywords: ['general', '窗口', '交互', '代理', '快捷键'], isSection: true },
  { id: 'general:open-mode', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '设置打开方式', matchText: '设置打开方式', keywords: ['全屏', '弹窗', 'dialog', 'full', 'settings'] },
  { id: 'general:window-close', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '关闭窗口时', matchText: '关闭窗口时', keywords: ['退出', '后台', '托盘', 'quit', 'background'] },
  { id: 'general:command-palette-tabs', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '命令面板显示分类标签栏', matchText: '命令面板显示分类标签栏', keywords: ['command', 'palette', 'tab', '标签', '快捷键', 'ctrl+k', 'cmd+k'] },
  { id: 'general:search-jump-to-match', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '搜索打开文章时自动跳转并高亮', matchText: '搜索打开文章时自动跳转并高亮', keywords: ['search', 'jump', 'highlight', '搜索', '跳转', '高亮', '呼吸', '定位'] },
  { id: 'general:clipboard-watch', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '剪贴板链接检测', matchText: '剪贴板', keywords: ['clipboard', '稍后读', '链接', 'url', '复制'] },
  { id: 'general:network-proxy', tab: 'general', tabTitle: '通用', groupLabel: '常规', label: '网络代理', matchText: '网络代理', keywords: ['proxy', 'http', 'socks5', '系统代理', '网络', '梯子'] },

  // ── 常规 · 外观与主题 ──
  { id: 'tab:appearance', tab: 'appearance', tabTitle: '外观与主题', groupLabel: '常规', label: '外观与主题', keywords: ['appearance', 'theme', '皮肤', '深色', '浅色', '暗黑'], isSection: true },
  { id: 'appearance:theme-mode', tab: 'appearance', tabTitle: '外观与主题', groupLabel: '常规', label: '主题外观模式', matchText: '外观与动效', keywords: ['dark', 'light', 'system', '浅色', '深色', '跟随系统'] },
  { id: 'appearance:animation', tab: 'appearance', tabTitle: '外观与主题', groupLabel: '常规', label: '动画与减弱动效', matchText: '动画', keywords: ['motion', 'reduce motion', '动效', '流畅', '精简', '关闭'] },
  { id: 'appearance:default-theme', tab: 'appearance', tabTitle: '外观与主题', groupLabel: '常规', label: '默认主题样式（圆角 / 强调色 / 密度 / 毛玻璃）', matchText: '默认主题样式', keywords: ['radius', 'accent', 'density', 'acrylic', '毛玻璃', '亚克力', '透明', '边框'] },
  { id: 'appearance:theme-gallery', tab: 'appearance', tabTitle: '外观与主题', groupLabel: '常规', label: '主题方案与自定义主题', matchText: '主题方案', keywords: ['css', 'zip', '导入主题', '内置主题', '电子墨水', '瑞士主义', '新拟态'] },

  // ── 常规 · 通知 ──
  { id: 'tab:notifications', tab: 'notifications', tabTitle: '通知', groupLabel: '常规', label: '通知设置', keywords: ['notification', 'push', '推送', '提醒', '飞书', 'telegram', 'webhook'], isSection: true },
  { id: 'notifications:system', tab: 'notifications', tabTitle: '通知', groupLabel: '常规', label: '系统原生通知与图标角标', matchText: '通知中心与系统提醒', keywords: ['badge', 'bell', '红点', '未读数', '系统通知', 'toast'] },
  { id: 'notifications:share', tab: 'notifications', tabTitle: '通知', groupLabel: '常规', label: '文章发送默认条数与摘要字数', matchText: '文章发送', keywords: ['share', '条数', '摘要'] },

  // ── 阅读与内容 · 浏览与阅读 ──
  { id: 'tab:reader', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '浏览与阅读', keywords: ['reader', '排版', '字体', 'today', '列表', '瀑布流'], isSection: true },
  { id: 'reader:startup', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '启动默认视图与 Today 风格', matchText: '启动与 Today', keywords: ['startup', 'today', 'bento', '报刊', '简报', '聚焦'] },
  { id: 'reader:list-view', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '默认文章视图、列表密度与瀑布流图片', matchText: '列表与瀑布流', keywords: ['list', 'masonry', '缩略图', '密度', '比例'] },
  { id: 'reader:typography', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '阅读字体、字号、行高与正文宽度', matchText: '阅读方式与排版', keywords: ['font', 'size', 'line-height', 'width', '代码高亮', '衬线', '无衬线', '等宽'] },
  { id: 'reader:auto-read', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '自动标为已读与划词工具栏', matchText: '阅读交互与已读', keywords: ['auto read', 'selection', '复制格式', 'markdown', '高亮'] },
  { id: 'reader:outline-toolbar', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '文章目录与常驻工具栏按钮', matchText: '目录与工具栏', keywords: ['outline', 'toc', 'toolbar', '大纲'] },
  { id: 'reader:image-viewer', tab: 'reader', tabTitle: '浏览与阅读', groupLabel: '阅读与内容', label: '图片查看与滚轮缩放', matchText: '图片查看', keywords: ['image', 'zoom', 'lightbox', '看图'] },

  // ── 阅读与内容 · 订阅 / 分类 ──
  { id: 'tab:feeds', tab: 'feeds', tabTitle: '订阅', groupLabel: '阅读与内容', label: '订阅源管理与定时刷新', keywords: ['feed', 'rss', 'atom', '刷新频率', '添加订阅', '订阅管理'], isSection: true },
  { id: 'tab:categories', tab: 'categories', tabTitle: '分类', groupLabel: '阅读与内容', label: '分类管理与概览追踪', keywords: ['category', 'overview', '概览', '头图', '追踪', '简报'], isSection: true },

  // ── AI 与扩展 ──
  { id: 'tab:ai', tab: 'ai', tabTitle: '服务与模型', groupLabel: 'AI 与扩展', label: 'AI 服务商、模型与用途分配', keywords: ['provider', 'model', 'openai', 'claude', 'gemini', 'ollama', 'api key', '模型'], isSection: true },
  { id: 'tab:chat', tab: 'chat', tabTitle: 'AI 助手', groupLabel: 'AI 与扩展', label: 'AI 助手设置', keywords: ['chat', 'assistant', '生成式', 'openui', '工作区'], isSection: true },
  { id: 'chat:display', tab: 'chat', tabTitle: 'AI 助手', groupLabel: 'AI 与扩展', label: '聊天显示与生成式 UI', matchText: '聊天显示', keywords: ['openui', 'generative ui', '代码主题', '工具栏', '服务商'] },
  { id: 'chat:runtime', tab: 'chat', tabTitle: 'AI 助手', groupLabel: 'AI 与扩展', label: '对话运行、重试与默认工作区目录', matchText: '对话与运行', keywords: ['retry', 'rounds', 'workspace', '队列', '引导', '复制格式'] },
  { id: 'tab:article-ai', tab: 'article-ai', tabTitle: '文章 AI', groupLabel: 'AI 与扩展', label: '文章 AI 自动评估与精选方案', keywords: ['featured', 'score', '评分', '权重', '精选', '自动评估'], isSection: true },
  { id: 'tab:translation', tab: 'translation', tabTitle: '翻译', groupLabel: 'AI 与扩展', label: '翻译引擎、双语与提示词', keywords: ['translate', 'deepl', 'google', 'edge', 'bilingual', '自动翻译', '译文'], isSection: true },
  { id: 'tab:tool-permissions', tab: 'tool-permissions', tabTitle: '权限与终端', groupLabel: 'AI 与扩展', label: 'AI 工具审批与终端权限', keywords: ['permission', 'approval', 'terminal', 'shell', '审批', '安全'], isSection: true },
  { id: 'tab:mcp', tab: 'mcp', tabTitle: 'MCP', groupLabel: 'AI 与扩展', label: 'MCP 扩展与服务端配置', keywords: ['mcp', 'server', 'stdio', 'http', 'sse', '工具扩展'], isSection: true },
  { id: 'tab:skills', tab: 'skills', tabTitle: 'Skills', groupLabel: 'AI 与扩展', label: 'Skills 技能管理', keywords: ['skill', '技能', 'slash', '提示词'], isSection: true },

  // ── 数据与系统 ──
  { id: 'tab:data', tab: 'data', tabTitle: '数据与存储', groupLabel: '数据与系统', label: '数据与存储（OPML / 媒体缓存 / 空间清理）', keywords: ['opml', 'cache', 'vacuum', 'storage', '导入', '导出', '清理', '搜索索引'], isSection: true },
  { id: 'data:opml', tab: 'data', tabTitle: '数据与存储', groupLabel: '数据与系统', label: 'OPML 导入与导出', matchText: 'OPML', keywords: ['opml', 'import', 'export', 'rss', '导入', '导出', '迁移'] },
  { id: 'tab:backup', tab: 'backup', tabTitle: '备份与恢复', groupLabel: '数据与系统', label: '备份与恢复（本地 .fhbak / S3 云备份）', keywords: ['backup', 'restore', 's3', 'fhbak', '导出备份', '云端备份', '加密密码'], isSection: true },
  { id: 'tab:archives', tab: 'archives', tabTitle: '归档管理', groupLabel: '数据与系统', label: '归档管理（文章 / 会话 / 分组）', keywords: ['archive', '归档', '回收', '恢复', '永久删除'], isSection: true },
  { id: 'tab:stats', tab: 'stats', tabTitle: '统计', groupLabel: '数据与系统', label: '阅读与 AI 使用统计', keywords: ['stats', 'heatmap', 'token', '热力图', '阅读时长', '用量'], isSection: true },
  { id: 'tab:logs', tab: 'logs', tabTitle: '日志', groupLabel: '数据与系统', label: '运行日志与保留天数', keywords: ['log', 'debug', '日志', '排错', '诊断'], isSection: true },
  { id: 'tab:about', tab: 'about', tabTitle: '关于', groupLabel: '数据与系统', label: '关于折栈、软件更新与开发者模式', keywords: ['about', 'update', 'version', 'developer', '检查更新', '版本号', '开发者模式'], isSection: true },
  { id: 'about:onboarding', tab: 'about', tabTitle: '关于', groupLabel: '数据与系统', label: '新手引导', matchText: '新手引导', keywords: ['onboarding', 'guide', 'welcome', 'setup', '新手', '引导', '入门', '向导'] },
]

export type MatchedSetting = {
  item: SettingRegistryItem
  score: number
  ranges: MatchRange[]
}

type Translate = ReturnType<typeof useUI>
const settingLabels: Record<string, Parameters<Translate>[0]> = {
  'appearance:theme-gallery': 'look_gallery',
  'notifications:system': 'prefs_system',
  'notifications:share': 'chatPref_share',
  'chat:display': 'chatPref_display',
  'chat:runtime': 'chatPref_runtime',
  'tab:mcp': 'cmd_mcp',
  'tab:skills': 'cmd_skills',
  'appearance:theme-mode': 'look_theme',
  'appearance:animation': 'look_animation',
  'appearance:default-theme': 'look_style',
  'reader:startup': 'layout_startup',
  'reader:list-view': 'layout_views',
  'reader:typography': 'layout_typography',
  'reader:auto-read': 'layout_interaction',
  'reader:outline-toolbar': 'layout_outline',
  'reader:image-viewer': 'layout_viewer',
  'general:language': 'language',
  'general:network-proxy': 'proxy_title',
  'general:access': 'access_title',
  'general:window-close': 'general_close',
  'general:open-mode': 'general_open',
  'general:command-palette-tabs': 'general_tabs',
  'general:search-jump-to-match': 'general_searchJump',
  'general:clipboard-watch': 'general_clipboard',
  'about:onboarding': 'onboarding_title',
}

export function translateSetting(item: SettingRegistryItem, t: Translate): SettingRegistryItem {
  const tabTitle = item.tab === 'skills' || item.tab === 'mcp' ? item.tabTitle : t(item.tab)
  const groupLabel = t(['general','appearance','notifications'].includes(item.tab) ? 'basic'
    : ['reader','feeds','categories'].includes(item.tab) ? 'content'
    : ['ai','chat','article-ai','translation','tool-permissions','skills','mcp'].includes(item.tab) ? 'extensions' : 'software')
  const key = settingLabels[item.id]
  const label = key ? t(key) : item.isSection && tabTitle !== item.tabTitle ? tabTitle : item.label
  return {...item, label, tabTitle, groupLabel, keywords: [...item.keywords, item.label, item.tabTitle] }
}

export function searchSettingsRegistry(query: string, t?: ReturnType<typeof useUI>): MatchedSetting[] {
  const entries = SETTINGS_REGISTRY.filter(item => availableSetting(item.tab) && (!webMode || !['general:network-proxy','general:window-close'].includes(item.id)))
  const localized = t ? entries.map(item => translateSetting(item,t)) : entries
  const trimmed = query.trim()
  if (!trimmed) {
    return localized.filter(item => item.isSection).map(item => ({ item, score: 0, ranges: [] }))
  }
  const matched: MatchedSetting[] = []
  for (const item of localized) {
    const res = scoreSearchableItem(trimmed, item.label, `${item.groupLabel} · ${item.tabTitle}`, item.keywords)
    if (!res) continue
    // 具体设置项稍微加一点权，避免只搜出模糊大类
    const specificityBoost = item.isSection ? 0 : 6
    matched.push({ item, score: res.score + specificityBoost, ranges: res.ranges })
  }
  matched.sort((a, b) => b.score - a.score)
  return matched
}
