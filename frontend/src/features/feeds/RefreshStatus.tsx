import { useUI } from '@/i18n'
import { AnimatedNumber } from '@/components/animated-number'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { Button } from '@/components/ui/button'
import { MorphingContent } from '@/components/ui/morphing-state'
import { Progress } from '@/components/ui/progress'
import { cancelRefresh } from '@/lib/refresh'
import { isRefreshing, useRefresh } from '@/stores/refresh'

export function RefreshStatus() {
  const uiText = useUI()
  const snapshot = useRefresh(state => state.snapshot)
  const active = Boolean(snapshot && isRefreshing(snapshot))
  const cancelling = snapshot?.status === 'cancelling'

  return (
    <AnimatedCollapse open={active}>
      {snapshot && active && (
        <div className="refresh-status" role="status">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <MorphingContent stateKey={cancelling ? 'cancelling' : 'refreshing'}>
              {cancelling ? uiText('feed_cancelling') : uiText('feed_refreshing')}
            </MorphingContent>
            <span>·</span>
            <span>
              <AnimatedNumber value={snapshot.completed} />/{snapshot.total}
            </span>
          </span>
          <Progress className="w-24 shrink-0" aria-label={uiText('feed_progress')} value={snapshot.completed} max={Math.max(1, snapshot.total)} />
          <Button size="sm" variant="ghost" disabled={cancelling} onClick={() => { void cancelRefresh() }}>{uiText('feed_cancel')}</Button>
        </div>
      )}
    </AnimatedCollapse>
  )
}
