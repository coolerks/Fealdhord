import { afterEach, expect, it, vi } from 'vitest'
import { defaults, effective, newTracking, useTracking, landingFor } from './tracking'
import { bounds, loadOverview, requestRange, savedOverviewRange, saveOverviewRange } from './overview-data'

const overview = vi.hoisted(() => vi.fn())
vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/service', () => ({
  Overview: overview,
}))

const category = {
  id: 'overview-test',
  name: '追踪',
  icon: 'folder',
  color: '',
  description: '',
  parent_id: '',
  revision: 1,
  sort_position: 1,
  unread: 1,
  total: 1,
}
const first = { id: 'a', title: '一', date: '2026-12-10', feed: '订阅' }
const next = { ...first, id: 'b', title: '二' }

afterEach(() => {
  useTracking.getState().save(category.id)
  overview.mockReset()
})

it('旧分类或关闭追踪时始终打开文章，单分类优先', () => {
  expect(landingFor(undefined, 'overview')).toBe('articles')
  expect(landingFor({ ...newTracking, enabled: false }, 'overview')).toBe('articles')
  expect(landingFor({ ...newTracking, landing: 'articles' }, 'overview')).toBe('articles')
  expect(landingFor(newTracking, 'overview')).toBe('overview')
})

it('自定义回顾保留本地日期，最近一天精确到小时', () => {
  expect(bounds('2026-11-01/2026-11-30', 0)).toEqual({ since: '2026-11-01', until: '2026-11-30' })
  expect(bounds('1', 86400000).since).toBe(new Date(0).toISOString())
})

it('新文章不改变旧引用顺序，移出来源后不再展示旧简报，浏览不请求模型', async () => {
  useTracking.getState().save(category.id, newTracking)
  const report = { summary: { text: '摘要', refs: [1] }, events: [], progress: [], picks: [] }
  overview
    .mockResolvedValueOnce({ sources: [first], fingerprint: 'a', report,notes:[{note:'私密批注'}],reading:{a:{read:true}} })
    .mockResolvedValueOnce({ sources: [next, first], fingerprint: 'ba' })
    .mockResolvedValueOnce({ sources: [next], fingerprint: 'b' })
  await loadOverview(category, newTracking, '7', 'manual')
  const retained = await loadOverview(category, newTracking, '7', 'read')
  expect(retained.sources?.[0].id).toBe('a')
  expect(retained.added).toBe(1)
  expect(retained.sources?.[1].id).toBe('b')
  expect(localStorage.getItem('overview.v1.'+category.id+'.7')).not.toContain('私密批注')
  expect((await loadOverview(category, newTracking, '7', 'read')).report).toBeNull()
  expect(overview.mock.calls.map(([req]) => req.generate)).toEqual([true, false, false])
})

it('无配置的 AI 分类动态跟随全局，手动关闭、手动更新和内置图优先', () => {
  const global = { ...defaults, enabled: false, hours: 6, notify: true }
  expect(effective(undefined, global)).toMatchObject({ enabled: false, hours: 6, notify: true, cover: 'article' })
  expect(effective(undefined, global, true).enabled).toBe(true)
  expect(effective({ ...newTracking, enabled: true, hours: 0, notify: false, cover: 'builtin' }, global)).toMatchObject(
    { enabled: true, hours: 0, notify: false, cover: 'builtin' },
  )
  expect(effective({ ...newTracking, enabled: false }, defaults).enabled).toBe(false)
})

it('无显式配置的订阅也保存概览且不覆盖同名分类', async () => {
  const feed = { ...category, id: 'feed:' + category.id }
  overview.mockResolvedValue({ fingerprint: 'a', sources: [first], report: { summary: { text: '简报', refs: [1] } } })
  try {
    await loadOverview(feed, newTracking, '7', 'manual')
    expect(overview).toHaveBeenCalledWith(expect.objectContaining({ category: feed.id }))
    expect(localStorage.getItem('overview.v1.' + feed.id + '.7')).toContain('简报')
    expect(localStorage.getItem('overview.v1.' + category.id + '.7')).toBeNull()
  } finally {
    useTracking.getState().save(feed.id)
  }
})

it('智能近期、仅未读与最新篇数构造正确请求，并按分类记忆范围', () => {
  const now = Date.parse('2026-12-12T00:00:00Z')
  expect(requestRange('smart', now)).toMatchObject({ mode: 'smart', limit: 20, until: '2026-12-12T00:00:00.000Z' })
  expect(requestRange('unread', now)).toEqual({ mode: 'unread', limit: 40, since: '', until: '' })
  expect(requestRange('latest:20', now)).toEqual({ mode: 'latest', limit: 20, since: '', until: '' })
  expect(requestRange('7', now)).toMatchObject({ mode: '', until: '2026-12-12T00:00:00.000Z' })

  expect(savedOverviewRange(category.id)).toBe('smart')
  saveOverviewRange(category.id, 'unread')
  expect(savedOverviewRange(category.id)).toBe('unread')
  saveOverviewRange(category.id, 'last:12345')
  expect(savedOverviewRange(category.id)).toBe('unread')
  useTracking.getState().save(category.id)
  expect(savedOverviewRange(category.id)).toBe('smart')
})
