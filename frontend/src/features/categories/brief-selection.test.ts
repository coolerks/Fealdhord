import { expect, it } from 'vitest'
import { recommend, selectSources } from './brief-selection'

const sources = ['a', 'b', 'c', 'd'].map((id, i) => ({
  id,
  title: id,
  feed: i < 2 ? '日报' : '周刊',
  date: '2026-12-12',
}))
const reading = {
  a: { score: 82, read: true, favorite: true },
  b: { score: 96, reason: '技术细节丰富', read: false, favorite: true },
  c: { score: 90, read: false, favorite: false },
  d: { read: false, favorite: true },
}

it('未生成简报时优先使用真实精选，生成后补充 AI 推荐并去重', () => {
  const top = recommend(sources, reading, [], sources, 3)
  expect(top.map((s) => s.source.id)).toEqual(['b', 'c', 'a'])
  expect(top[0].reason).toBe('技术细节丰富')
  const mixed = recommend(
    sources,
    reading,
    [
      { text: '推荐', refs: [4] },
      { text: '补充', refs: [2] },
    ],
    sources,
    3,
  )
  expect(mixed.map((s) => s.source.id)).toEqual(['d', 'b', 'c'])
  expect(mixed[0].score).toBeUndefined()
  expect(recommend(sources, reading, [], sources, 0)).toEqual([])
})
it('日期、议题、来源、未读与收藏按交集筛选，保留原始引用序号', () => {
  const filters = {
    topic: { label: '开发', ids: ['a', 'b', 'c'] },
    feed: { label: '日报', ids: ['a', 'b'] },
    date: { label: '12/12', ids: ['b', 'd'] },
  }
  const result = selectSources(sources, reading, { ...filters, status: { label: 'unread' } })
  expect(result).toEqual([sources[1]])
  expect(recommend(result, reading, [{ text: '证据', refs: [2] }], sources, 3)[0].reason).toBe('证据')
  expect(selectSources(sources, reading, { status: { label: 'favorites' } })).toHaveLength(3)
})
