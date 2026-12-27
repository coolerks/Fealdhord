import { useUI } from '@/i18n'
import { useQuery } from '@tanstack/react-query'
import { FeaturedStatus } from '../../../bindings/github.com/coolerks/Fealdhord/internal/articleai/api'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { CircleAlert, Rss, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

type Props = {
  scope: string
  searching: boolean
  loading: boolean
  failed: boolean
  onRetry: () => void
  onClearSearch: () => void
  onSettings: (section: 'article-ai' | 'feeds') => void
}

export function LibraryEmpty({ scope, searching, loading, failed, onRetry, onClearSearch, onSettings }: Props) {
  const uiText = useUI()
  const featured = scope === 'featured'
  const status = useQuery({
    queryKey: ['article-ai', 'featured-status'],
    queryFn: () => FeaturedStatus(),
    enabled: featured && !searching && !loading && !failed,
    retry: false,
    refetchInterval: 15_000,
  })
  let title = '暂无文章'
  if (scope === 'favorites') title = '暂无收藏'
  if (scope === 'unread') title = '没有未读文章'
  if (featured) {
    const titles: Record<string, string> = {
      disabled: '精选尚未启用',
      unconfigured: '精选尚未分配可用模型',
      ready: '暂无符合条件的精选文章',
      pending: '等待评估精选文章',
      paused: status.data?.code === 'BudgetExceeded' ? '精选评估已达到请求预算' :
        status.data?.code === 'RateLimitError' ? '精选评估暂时受模型限流' :
        status.data?.code === 'AuthenticationError' || status.data?.code === 'CredentialError' ? '精选模型凭据不可用' : '精选评估等待重试',
    }
    title = status.isError ? '暂时无法读取精选评估状态' : titles[status.data?.state ?? ''] ?? '正在读取精选评估状态…'
  }
  if (searching) title = '没有找到匹配文章'
  if (loading) title = '正在读取文章…'
  if (failed) title = '暂时无法读取文章'
  const Icon = failed ? CircleAlert : searching ? Search : featured ? Sparkles : Rss

  let action = null
  if (failed) action = <Button variant="outline" onClick={onRetry}>重新读取文章</Button>
  else if (!loading && searching) action = <Button variant="outline" onClick={onClearSearch}>{uiText('general_clear')}</Button>
  else if (!loading && (featured || scope === 'all')) {
    action = <Button variant="outline" onClick={() => onSettings(featured ? 'article-ai' : 'feeds')}>{featured ? '文章 AI 设置' : '订阅管理'}</Button>
  }

  return <Empty className="library-empty">
    <EmptyHeader><EmptyMedia variant="icon"><AnimatedGlyph icon={Icon} meaning={failed?"badge-alert":searching?"search":featured?"ai":"radio-tower"}/></EmptyMedia><EmptyTitle>{title}</EmptyTitle></EmptyHeader>
    {action && <EmptyContent>{action}</EmptyContent>}
  </Empty>
}
