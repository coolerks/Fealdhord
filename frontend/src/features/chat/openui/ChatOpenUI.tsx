import { useUI } from '@/i18n'
import { disableAutoOpenUIDevtools } from './devtools'
disableAutoOpenUIDevtools()

import { Component, memo, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Renderer } from '@openuidev/react-lang'
import type { OpenUIError, ParseResult } from '@openuidev/react-lang'
import { AlertTriangle, Check, Code2, Copy, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { safeExternalURL } from '../markdown-links'
import { OpenUICanSubmit, type OpenUIActionPayload } from './actions'
import { openuiLibrary } from './library'

class OpenUIErrorBoundary extends Component<
  { children: ReactNode; resetKey: string; onCatch: (message: string) => void },
  { hasError: boolean; resetKey: string }
> {
  state = { hasError: false, resetKey: '' }

  static getDerivedStateFromProps(
    nextProps: { resetKey: string },
    prevState: { hasError: boolean; resetKey: string },
  ) {
    if (nextProps.resetKey !== prevState.resetKey) {
      return { hasError: false, resetKey: nextProps.resetKey }
    }
    return null
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    this.props.onCatch(error.message || '')
  }

  render() {
    if (this.state.hasError) return null
    return this.props.children
  }
}

export const ChatOpenUI = memo(function ChatOpenUI({
  code,
  streaming,
  onAction,
  submitDisabled = false,
}: {
  code: string
  streaming: boolean
  onAction?: (event: OpenUIActionPayload) => void
  submitDisabled?: boolean
}) {
  const uiText = useUI()
  const canSubmit = Boolean(onAction) && !submitDisabled && !streaming
  const [showSource, setShowSource] = useState(false)
  const [copied, setCopied] = useState(false)
  const [parseErrors, setParseErrors] = useState<OpenUIError[]>([])
  const [missingRoot, setMissingRoot] = useState(false)
  const [renderCrash, setRenderCrash] = useState<{ code: string; message: string }>()

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const handleErrors = useCallback((errors: OpenUIError[]) => {
    setParseErrors(errors.filter(err => err.severity !== 'warning'))
  }, [])

  const handleParseResult = useCallback((result: ParseResult | null) => {
    setMissingRoot(Boolean(result && !result.root))
  }, [])

  const handleAction = useCallback(
    (event: OpenUIActionPayload) => {
      if (event.type === 'continue_conversation' && !canSubmit) return
      if (event.type === 'open_url') {
        const url = safeExternalURL(event.params?.url)
        if (!url) {
          void notify(uiText('openui_url'), undefined, true)
          return
        }
        void native.openURL(url).catch(() => notify(uiText('reader_openError'), undefined, true))
        return
      }
      if (event.type === 'CopyText') {
        const text = typeof event.params?.text === 'string' ? event.params.text : ''
        if (!text) return
        void native
          .copy(text)
          .then(() => notify(typeof event.params?.label === 'string' ? uiText('openui_copied', { label: event.params.label }) : uiText('openui_clipboard')))
          .catch(() => notify(uiText('openui_failed'), undefined, true))
        return
      }
      onAction?.(event)
    },
    [canSubmit, onAction, uiText],
  )

  async function copySource() {
    try {
      await native.copy(code)
      setCopied(true)
      void notify(uiText('openui_sourceOk'))
    } catch {
      void notify(uiText('openui_failed'), undefined, true)
    }
  }

  const crash = renderCrash?.code === code ? renderCrash.message || uiText('openui_crash') : ''
  const hasFatalError = !streaming && (Boolean(crash) || parseErrors.length > 0 || missingRoot)
  const errorText = crash || parseErrors[0]?.message || (missingRoot ? uiText('openui_root') : '')

  return (
    <div className="chat-openui group/openui relative my-2.5 min-w-0">
      <div className="mb-1 flex items-center justify-end gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/openui:opacity-100">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={showSource ? uiText('openui_interactive') : uiText('openui_source')}
              onClick={() => setShowSource(v => !v)}
            >
              {showSource ? <Eye className="size-3.5" /> : <Code2 className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{showSource ? uiText('openui_view') : uiText('diagram_source')}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={uiText('openui_copy')}
              onClick={() => void copySource()}
            >
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? uiText('reader_copied') : uiText('diagram_copySource')}</TooltipContent>
        </Tooltip>
      </div>

      {showSource ? (
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-background/80 p-3 font-mono text-xs leading-relaxed text-foreground">
          <code>{code}</code>
        </pre>
      ) : (
        <>
          <OpenUIErrorBoundary resetKey={code} onCatch={msg => setRenderCrash({ code, message: msg })}>
            <OpenUICanSubmit.Provider value={canSubmit}>
              <div className="min-w-0">
                <Renderer
                  response={code}
                  library={openuiLibrary}
                  isStreaming={streaming}
                  onAction={handleAction}
                  onError={handleErrors}
                  onParseResult={handleParseResult}
                />
              </div>
            </OpenUICanSubmit.Provider>
          </OpenUIErrorBoundary>

          {hasFatalError && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-foreground">
              <span className="flex min-w-0 items-center gap-1.5">
                <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate">{uiText('openui_error', { error: errorText })}</span>
              </span>
              <Button type="button" variant="outline" size="xs" onClick={() => setShowSource(true)}>
                {uiText('diagram_source')}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
})
