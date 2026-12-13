import { cn } from '@/lib/utils'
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
import type { TodayViewSharedProps } from '../today-types'

export function BentoView(props: TodayViewSharedProps) {
  const { snapshot, visibleModules } = props
  const show = (id: Parameters<typeof visibleModules.has>[0]) => visibleModules.has(id)

  const showBriefing = show('briefing')
  const showPace = show('reading_pace')
  const showPicks = show('picks')
  const showRare = show('rare_gems')
  const showTopics = show('topics')
  const showReadLater = show('read_later')
  const showOnThisDay = show('on_this_day')
  const showNotes = show('today_notes')
  const showPulse = show('feed_pulse')
  const showStream = show('article_stream')

  const midCards = [showTopics, showReadLater, showOnThisDay].filter(Boolean).length

  return (
    <div className="mx-auto max-w-[1320px] space-y-4">
      <EmptyDateBanner
        snapshot={snapshot}
        onSelectDate={props.onSelectDate}
        onRefreshFeeds={props.onRefreshFeeds}
      />

      {(showBriefing || showPace) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {showBriefing && (
            <BriefingModule
              briefing={snapshot.briefing}
              aiAvailable={snapshot.ai_available}
              hasArticles={snapshot.articles.length > 0}
              pending={props.briefingPending}
              error={props.briefingError}
              onGenerate={props.onGenerateBriefing}
              onOpenArticle={id => props.onOpenArticle(id)}
              onAskAI={props.onAskAI}
              className={showPace ? 'lg:col-span-8' : 'lg:col-span-12'}
            />
          )}
          {showPace && (
            <ReadingPaceModule
              stats={snapshot.stats}
              onOpenStats={props.onOpenStats}
              className={showBriefing ? 'lg:col-span-4' : 'lg:col-span-12'}
            />
          )}
        </div>
      )}

      {(showPicks || showRare) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {showPicks && (
            <PicksModule
              picks={snapshot.picks}
              showImages={props.showImages}
              onOpenArticle={id => props.onOpenArticle(id)}
              onToggleRead={props.onToggleRead}
              onToggleFavorite={props.onToggleFavorite}
              columns={showRare ? 2 : 3}
              className={showRare ? 'lg:col-span-8' : 'lg:col-span-12'}
            />
          )}
          {showRare && (
            <RareGemsModule
              gems={snapshot.rare_gems}
              onOpenArticle={id => props.onOpenArticle(id)}
              className={showPicks ? 'lg:col-span-4' : 'lg:col-span-12'}
            />
          )}
        </div>
      )}

      {midCards > 0 && (
        <div
          className={cn(
            'grid grid-cols-1 gap-4',
            midCards === 2 && 'lg:grid-cols-2',
            midCards === 3 && 'lg:grid-cols-3',
          )}
        >
          {showTopics && <TopicsModule topics={snapshot.topics} onOpenArticle={id => props.onOpenArticle(id)} />}
          {showReadLater && (
            <ReadLaterModule
              items={snapshot.read_later}
              total={snapshot.read_later_total}
              onOpenArticle={id => props.onOpenArticle(id)}
              onNextBatch={props.onNextReadLater}
              onOpenSaveURL={props.onOpenSaveURL}
            />
          )}
          {showOnThisDay && (
            <OnThisDayModule
              items={snapshot.on_this_day}
              onOpenArticle={props.onOpenArticle}
            />
          )}
        </div>
      )}

      {(showNotes || showPulse) && (
        <div className={cn('grid grid-cols-1 gap-4', showNotes && showPulse && 'lg:grid-cols-2')}>
          {showNotes && <TodayNotesModule notes={snapshot.today_notes} onOpenArticle={props.onOpenArticle} />}
          {showPulse && <FeedPulseModule pulse={snapshot.feed_pulse} onRetryFeed={props.onRetryFeed} />}
        </div>
      )}

      {showStream && (
        <ArticleStreamModule
          articles={snapshot.articles}
          onOpenArticle={id => props.onOpenArticle(id)}
          onToggleRead={props.onToggleRead}
          onToggleFavorite={props.onToggleFavorite}
          onMarkAllRead={props.onMarkAllRead}
        />
      )}
    </div>
  )
}
