import {
  ArticleStreamModule,
  BriefingModule,
  EmptyDateBanner,
  FeedPulseModule,
  OnThisDayModule,
  PicksModule,
  RareGemsModule,
  ReadingPaceModule,
  ReadLaterModule,
  TodayNotesModule,
  TopicsModule,
} from '../TodayModules'
import { formatDuration, type TodayViewSharedProps } from '../today-types'

export function DigestView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* 极简一行摘要 */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {snapshot.is_today ? '今日简报' : `${snapshot.display_date} 回顾`}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {snapshot.date_key} {snapshot.weekday} · 新增 {snapshot.stats.total_articles} 篇 · 未读 {snapshot.stats.unread_articles} 篇 · 已读 {formatDuration(snapshot.stats.reading_seconds)}
          </p>
        </div>
      </div>

      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {show('briefing') && (
        <BriefingModule
          variant="minimal"
          briefing={snapshot.briefing}
          aiAvailable={snapshot.ai_available}
          hasArticles={snapshot.articles.length > 0}
          pending={props.briefingPending}
          error={props.briefingError}
          onGenerate={props.onGenerateBriefing}
          onOpenArticle={id => props.onOpenArticle(id)}
          onAskAI={props.onAskAI}
        />
      )}

      {show('picks') && (
        <PicksModule
          picks={snapshot.picks}
          showImages={props.showImages}
          onOpenArticle={id => props.onOpenArticle(id)}
          onToggleRead={props.onToggleRead}
          onToggleFavorite={props.onToggleFavorite}
          columns={1}
        />
      )}

      {show('rare_gems') && (
        <RareGemsModule gems={snapshot.rare_gems} onOpenArticle={id => props.onOpenArticle(id)} />
      )}

      {show('topics') && (
        <TopicsModule topics={snapshot.topics} onOpenArticle={id => props.onOpenArticle(id)} />
      )}

      {show('article_stream') && (
        <ArticleStreamModule
          articles={snapshot.articles}
          onOpenArticle={id => props.onOpenArticle(id)}
          onToggleRead={props.onToggleRead}
          onToggleFavorite={props.onToggleFavorite}
          onMarkAllRead={props.onMarkAllRead}
        />
      )}

      {show('reading_pace') && (
        <ReadingPaceModule stats={snapshot.stats} onOpenStats={props.onOpenStats} />
      )}

      {show('read_later') && (
        <ReadLaterModule
          items={snapshot.read_later}
          total={snapshot.read_later_total}
          onOpenArticle={id => props.onOpenArticle(id)}
          onNextBatch={props.onNextReadLater}
          onOpenSaveURL={props.onOpenSaveURL}
        />
      )}

      {show('today_notes') && (
        <TodayNotesModule notes={snapshot.today_notes} onOpenArticle={props.onOpenArticle} />
      )}

      {show('on_this_day') && (
        <OnThisDayModule items={snapshot.on_this_day} onOpenArticle={props.onOpenArticle} />
      )}

      {show('feed_pulse') && (
        <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} />
      )}
    </div>
  )
}
