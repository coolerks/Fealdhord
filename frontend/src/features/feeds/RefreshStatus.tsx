import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { AnimatedNumber } from '@/components/animated-number'
import { useRefresh, isRefreshing } from '@/stores/refresh'
import { cancelRefresh } from '@/lib/refresh'

export function RefreshStatus() {
  const snapshot = useRefresh(state => state.snapshot)
  if (!snapshot || !isRefreshing(snapshot)) return null
  const cancelling = snapshot.status === 'cancelling'
  return (
    <div className="refresh-status" role="status">
      <span className="tabular-nums">{cancelling ? '正在取消' : '正在刷新'} · <AnimatedNumber value={snapshot.completed} />/{snapshot.total}</span>
      <Progress className="w-24 shrink-0" aria-label="订阅刷新进度" value={snapshot.completed} max={Math.max(1, snapshot.total)} />
      <Button size="sm" variant="ghost" disabled={cancelling} onClick={() => { void cancelRefresh() }}>取消刷新</Button>
    </div>
  )
}
