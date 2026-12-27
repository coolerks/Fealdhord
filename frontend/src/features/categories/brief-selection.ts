import type {
  OverviewResult,
  OverviewSource,
  OverviewItem,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/articlesummary/models'

export type Dimension = 'topic' | 'date' | 'feed' | 'status' | 'goal'
export type Selection = Partial<Record<Dimension, { label: string; ids?: string[] }>>
export type Reading = OverviewResult['reading']

export function selectSources(sources: OverviewSource[], reading: Reading, filters: Selection) {
  return sources.filter((s) =>
    Object.values(filters).every(
      (f) =>
        !f ||
        (f.ids
          ? f.ids.includes(s.id)
          : f.label === 'unread'
            ? reading?.[s.id]?.read === false
            : reading?.[s.id]?.favorite),
    ),
  )
}

export function recommend(
  sources: OverviewSource[],
  reading: Reading,
  picks: OverviewItem[],
  all: OverviewSource[],
  count: number,
) {
  const reasons = new Map<string, string>()
  for (const item of picks)
    for (const ref of item.refs ?? []) {
      const source = all[ref - 1]
      if (source) reasons.set(source.id, item.text)
    }
  const ranked = sources
    .filter((s) => reading?.[s.id]?.score != null)
    .sort((a, b) => (reading?.[b.id]?.score ?? 0) - (reading?.[a.id]?.score ?? 0))
  const selected = new Set<OverviewSource>()
  const offered = Array.from(reasons.keys())
    .map((id) => sources.find((s) => s.id === id))
    .filter((s) => !!s)
  for (let i = 0; i < count; i++) {
    if (offered[i]) selected.add(offered[i])
    if (selected.size < count && ranked[i]) selected.add(ranked[i])
    if (selected.size >= count) break
  }
  if (!selected.size) for (const s of sources.slice(0, count)) selected.add(s)
  return Array.from(selected).map((source) => ({
    source,
    score: reading?.[source.id]?.score,
    reason: reasons.get(source.id) || reading?.[source.id]?.reason || '',
  }))
}
