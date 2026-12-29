import { expect, it, vi } from 'vitest'
import { todayAPI } from './today-api'

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/today/service', () => {
  const article = { feed_id: 'f' }
  const feed_icons = { f: 'data:image/png;base64,abc' }
  return {
    Snapshot: async () => ({
      feed_icons, articles: [article], picks: [article], topics: [{ articles: [article] }],
      rare_gems: [{ article }], read_later: [article],
      feed_pulse: { active_feeds: [article], failed_feeds: [article] },
    }),
    EarlierArticles: async () => ({ feed_icons, items: [article, { feed_id: 'old', feed_icon: 'legacy' }] }),
  }
})

it('restores icons across Today modules, earlier articles and legacy responses', async () => {
  const snap = await todayAPI.snapshot({})
  const earlier = await todayAPI.earlierArticles({ before_sort_at: 1, only_unread: false, limit: 10 })
  if (!earlier.items) throw new Error('missing earlier items')
  const articles = [snap.articles[0], snap.picks[0], snap.topics[0].articles[0],
    snap.rare_gems[0].article, snap.read_later[0], earlier.items[0]]
  for (const item of articles) expect(item.feed_icon).toBe('data:image/png;base64,abc')
  expect(snap.feed_pulse.active_feeds[0].icon).toBe(articles[0].feed_icon)
  expect(snap.feed_pulse.failed_feeds[0].icon).toBe(articles[0].feed_icon)
  expect(earlier.items[1].feed_icon).toBe('legacy')
})
