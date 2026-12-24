import { describe, expect, it } from 'vitest'
import { fuzzyMatchText, scoreSearchableItem, splitHighlightSegments } from './fuzzy-search'

describe('fuzzy-search', () => {
  it('matches exact and substring queries with highlight ranges', () => {
    const match = fuzzyMatchText('网络代理', '代理')
    expect(match).not.toBeNull()
    expect(match?.ranges).toEqual([[2, 4]])
    expect(splitHighlightSegments('网络代理', match!.ranges)).toEqual([
      { text: '网络', highlighted: false },
      { text: '代理', highlighted: true },
    ])
  })

  it('matches Chinese pinyin initials and highlights corresponding Han characters', () => {
    const match = fuzzyMatchText('网络代理', 'wldl')
    expect(match).not.toBeNull()
    expect(match?.ranges).toEqual([[0, 4]])

    const partial = fuzzyMatchText('未读文章', 'wd')
    expect(partial).not.toBeNull()
    expect(partial?.ranges).toEqual([[0, 2]])
  })

  it('scores primary matches higher than keyword aliases and supports multi-token queries', () => {
    const direct = scoreSearchableItem('代理', '网络代理', '通用', ['proxy', 'socks5'])
    const alias = scoreSearchableItem('proxy', '网络代理', '通用', ['proxy', 'socks5'])
    expect(direct).not.toBeNull()
    expect(alias).not.toBeNull()
    expect(direct!.score).toBeGreaterThan(alias!.score)

    const multi = scoreSearchableItem('通用 proxy', '网络代理', '通用', ['proxy', 'socks5'])
    expect(multi).not.toBeNull()
  })

  it('returns null when query does not match', () => {
    expect(fuzzyMatchText('备份与恢复', 'xyz')).toBeNull()
    expect(scoreSearchableItem('不存在的词', '备份与恢复', '数据与系统', ['s3'])).toBeNull()
  })
})
