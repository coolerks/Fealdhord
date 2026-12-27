import { expect, it } from 'vitest'
import { getToolMeta, summarizeToolActivity } from './tool-meta'

it('合并同类内置工具摘要、按优先级排序并取最高优先级图标', () => {
  const result = summarizeToolActivity([
    'notification.send',
    'article.get',
    'article.get_metadata',
    'article.search',
  ])
  expect(result).toEqual({
    text: '搜索了文章，读取了文章，发送了通知',
    icon: 'search',
  })
})

it('单个外部工具展示名称，多个外部工具合并为统一摘要并固定 wrench 图标', () => {
  expect(summarizeToolActivity(['github.create_issue'])).toEqual({
    text: '调用了 github.create_issue 工具',
    icon: 'wrench',
  })
  expect(summarizeToolActivity(['ext.a', 'ext.b', 'ext.a'])).toEqual({
    text: '调用了多个外部工具',
    icon: 'wrench',
  })
})

it('同一摘要的内置工具保持相同动画图标', () => {
  expect(getToolMeta('article.get').icon).toBe(getToolMeta('article.get_metadata').icon)
  expect(getToolMeta('article.mark_read').icon).toBe(getToolMeta('article.mark_unread').icon)
  expect(getToolMeta('schedule.create').icon).toBe(getToolMeta('schedule.delete').icon)
})

it.each(['article_ai.get_featured_assessment', 'article_ai_get_featured_assessment'])('精选评分工具 %s 使用中文读取摘要', (name) => {
  expect(getToolMeta(name)).toMatchObject({
    builtin: true,
    label: '读取精选评分',
    runningSummary: '查看精选评分中',
  })
  expect(summarizeToolActivity([name]).text).toBe('查看了精选评分')
})

it('按需加载 MCP 连接时显示内置工具摘要，外部工具保留名称', () => {
  expect(getToolMeta('load_mcp')).toMatchObject({
    builtin: true,
    label: '加载 MCP 连接',
    runningSummary: '加载 MCP 连接中',
  })
  expect(summarizeToolActivity(['load_mcp', 'mcp_server_lookup']).text)
    .toBe('加载了 MCP 连接，调用了 mcp_server_lookup 工具')
})

it('内置与外部工具均提供进行中摘要，且下划线与点号命名一致识别为内置工具', () => {
  expect(getToolMeta('article.list').runningSummary).toBe('获取文章列表中')
  expect(getToolMeta('article_list').runningSummary).toBe('获取文章列表中')
  expect(getToolMeta('article.search').runningSummary).toBe('搜索文章中')
  expect(getToolMeta('article.get').runningSummary).toBe('读取文章中')
  expect(getToolMeta('article.get_metadata').runningSummary).toBe('读取文章中')
  expect(getToolMeta('notification.send').runningSummary).toBe('发送通知中')
  expect(getToolMeta('github.create_issue').runningSummary).toBe('调用 github.create_issue 工具中')

  for (const name of [
    'feed_list', 'feed_get', 'feed_refresh', 'feed_refresh_status',
    'category_list', 'view_get_counts', 'opml_import', 'app_get_settings',
    'schedule_create', 'notification_channel_list', 'notification_send',
    'article_mark_read', 'article_favorite', 'article_ai_evaluate',
  ]) {
    const meta = getToolMeta(name)
    expect(meta.builtin, name).toBe(true)
    expect(meta.runningSummary, name).toBeTruthy()
  }

  expect(summarizeToolActivity(['feed_list', 'article_list', 'feed_refresh'])).toEqual({
    text: '查看了文章列表，查看了订阅，刷新了订阅',
    icon: 'layers',
  })
})

it('评估管理工具兼容内置和 MCP 名称', () => {
  expect(getToolMeta('article_ai.preview_job').label).toBe('预估评估范围')
  expect(getToolMeta('article_ai_create_job').label).toBe('创建评估任务')
  expect(getToolMeta('article_ai_control_job').label).toBe('管理评估任务')
})

it('相同译文不会合并不同工具组，别名仍按同组去重', () => {
  const result = summarizeToolActivity(['article.get', 'article_get', 'article.search'],
    key => key === 'activity_separator' ? ', ' : 'Done')
  expect(result).toEqual({ text: 'Done, Done', icon: 'search' })
})
