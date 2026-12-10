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
    this.props.onCatch(error.message || '生成式 UI 渲染异常')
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
  const canSubmit = Boolean(onAction) && !submitDisabled && !streaming
  const [showSource, setShowSource] = useState(false)
  const [copied, setCopied] = useState(false)
  const [parseErrors, setParseErrors] = useState<OpenUIError[]>([])
  const [missingRoot, setMissingRoot] = useState(false)
  const [renderCrash, setRenderCrash] = useState('')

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
          void notify('链接地址无效', undefined, true)
          return
        }
        void native.openURL(url).catch(() => notify('无法打开链接', undefined, true))
        return
      }
      if (event.type === 'CopyText') {
        const text = typeof event.params?.text === 'string' ? event.params.text : ''
        if (!text) return
        void native
          .copy(text)
          .then(() => notify(typeof event.params?.label === 'string' ? `已复制${event.params.label}` : '已复制到剪贴板'))
          .catch(() => notify('复制失败', undefined, true))
        return
      }
      onAction?.(event)
    },
    [canSubmit, onAction],
  )

  async function copySource() {
    try {
      await native.copy(code)
      setCopied(true)
      void notify('已复制 OpenUI 源码')
    } catch {
      void notify('复制失败', undefined, true)
    }
  }

  const hasFatalError = !streaming && (Boolean(renderCrash) || parseErrors.length > 0 || missingRoot)
  const errorText = renderCrash || parseErrors[0]?.message || (missingRoot ? '未定义有效的 root 根节点（需使用 OpenUI Lang 行式位置参数语法）' : '')

  return (
    <div className="chat-openui group/openui relative my-2.5 min-w-0">
      <div className="mb-1 flex items-center justify-end gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/openui:opacity-100">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={showSource ? '切换到交互界面' : '查看 OpenUI 源码'}
              onClick={() => setShowSource(v => !v)}
            >
              {showSource ? <Eye className="size-3.5" /> : <Code2 className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{showSource ? '查看界面' : '查看源码'}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="复制 OpenUI 源码"
              onClick={() => void copySource()}
            >
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? '已复制' : '复制源码'}</TooltipContent>
        </Tooltip>
      </div>

      {showSource ? (
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-background/80 p-3 font-mono text-xs leading-relaxed text-foreground">
          <code>{code}</code>
        </pre>
      ) : (
        <>
          <OpenUIErrorBoundary resetKey={code} onCatch={msg => setRenderCrash(msg)}>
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
                <span className="truncate">部分生成式 UI 语法无法解析：{errorText}</span>
              </span>
              <Button type="button" variant="outline" size="xs" onClick={() => setShowSource(true)}>
                查看源码
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
})
