import { AnimatedNumber } from '@/components/animated-number'
import { AnimatedCollapse } from '@/components/ui/animated-collapse'
import { Button } from '@/components/ui/button'
import { MorphingContent } from '@/components/ui/morphing-state'
import { Progress } from '@/components/ui/progress'
import { cancelRefresh } from '@/lib/refresh'
import { isRefreshing, useRefresh } from '@/stores/refresh'

export function RefreshStatus() {
  const snapshot = useRefresh(state => state.snapshot)
  const active = Boolean(snapshot && isRefreshing(snapshot))
  const cancelling = snapshot?.status === 'cancelling'

  return (
    <AnimatedCollapse open={active}>
      {snapshot && active && (
        <div className="refresh-status" role="status">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <MorphingContent stateKey={cancelling ? 'cancelling' : 'refreshing'}>
              {cancelling ? '正在取消' : '正在刷新'}
            </MorphingContent>
            <span>·</span>
            <span>
              <AnimatedNumber value={snapshot.completed} />/{snapshot.total}
            </span>
          </span>
          <Progress className="w-24 shrink-0" aria-label="订阅刷新进度" value={snapshot.completed} max={Math.max(1, snapshot.total)} />
          <Button size="sm" variant="ghost" disabled={cancelling} onClick={() => { void cancelRefresh() }}>取消刷新</Button>
        </div>
      )}
    </AnimatedCollapse>
  )
}
