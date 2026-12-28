import { useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { Check, CodeXml, Copy } from 'lucide-react'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { MorphingContent } from '@/components/ui/morphing-state'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'

export function CodeToolbar({ text, language }: { text: string; language?: string }) {
  const uiText = useUI()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  async function copy() {
    try {
      await native.copy(text)
      if (!mounted.current) return
      clearTimeout(timer.current)
      setCopied(true)
      timer.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      void notify(uiText('sharedUI_failed'), undefined, true)
    }
  }

  return <>
    <span className="reader-code-language"><CodeXml aria-hidden="true" />{language || uiText('sharedUI_plain')}</span>
    <SimpleTooltip content={copied ? uiText('reader_copied') : uiText('sharedUI_copy')}>
      <Button variant="ghost" size="icon-xs" className="reader-code-copy" aria-label={uiText('sharedUI_copy')}
        onClick={event => { event.stopPropagation(); void copy() }}>
        <MorphingContent stateKey={copied ? 'copied' : 'copy'}>
          {copied ? <Check aria-hidden="true" className="text-emerald-600 dark:text-emerald-400" /> : <AnimatedGlyph icon={Copy} meaning="copy" />}
        </MorphingContent>
      </Button>
    </SimpleTooltip>
    <span className="sr-only" role="status">{copied ? uiText('sharedUI_copied') : ''}</span>
  </>
}
