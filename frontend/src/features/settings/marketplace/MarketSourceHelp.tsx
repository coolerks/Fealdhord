import { useUI } from '@/i18n'
import { ExternalLink } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { native } from '@/lib/native'

export interface MarketSourceLink {
  label: string
  url: string
}

/**
 * 紧贴在「技能市场 / MCP 市场」Tab 旁的问号图标，悬停弹出 HoverCard 展示数据来源与安全免责声明。
 */
export function MarketSourceHelp({
  sources,
  staleMessage,
}: {
  sources: MarketSourceLink[]
  staleMessage?: string
}) {
  const uiText = useUI()
  return (
    <HoverCard openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          aria-label={uiText('market_noticeTitle')}
          className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AnimatedGlyph meaning="circle-help" className="size-3.5" />
        </button>
      </HoverCardTrigger>
      <HoverCardContent align="start" className="w-80 space-y-2 text-xs leading-relaxed">
        <div className="font-medium text-foreground">{uiText('market_noticeTitle')}</div>
        <p className="text-muted-foreground">{uiText('market_disclaimer')}</p>
        {staleMessage && <p className="text-amber-600 dark:text-amber-400">{staleMessage}</p>}
        {sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-2">
            {sources.map(src => (
              <button
                key={src.url}
                type="button"
                onClick={() => void native.openURL(src.url)}
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <span>{uiText('market_sourceLabel', { source: src.label })}</span>
                <ExternalLink className="size-3" />
              </button>
            ))}
          </div>
        )}
      </HoverCardContent>
    </HoverCard>
  )
}
