import { useUI } from '@/i18n'
import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { SemanticButton } from '@/components/semantic-button'
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AssessmentPanel } from './AssessmentPanel'
import { useArticleAISettings } from './settings-query'

export function AssessmentDialog({ ids, feed, close }: ({ ids: string[], feed?: never } | { ids?: never, feed: string }) & { close: () => void }) {
  const uiText = useUI()
  const settings = useArticleAISettings()
  return <Dialog open onOpenChange={open => { if (!open) close() }}>
    <DialogContent aria-describedby={undefined} className="sm:max-w-xl">
      <DialogHeader><DialogTitle>{uiText('nav_assess')}</DialogTitle></DialogHeader>
      <DialogBody>{settings.data ? <AssessmentPanel key={feed ?? ids?.join(',')} feed={feed} fixed={ids} requests={settings.data.requestsPerHour} tokens={settings.data.tokensPerHour} /> :
        settings.isError ? uiText('trialUI_loadError') : uiText('trialUI_loading')}</DialogBody>
    </DialogContent>
  </Dialog>
}

export function AssessmentShortcut({ ids, disabled }: { ids: string[], disabled?: boolean }) {
  const uiText = useUI()
  const [open, setOpen] = useState(false)
  return <>
    <SemanticButton icon={Sparkles} meaning="ai" disabled={disabled || !ids.length} label={uiText('nav_assess')} onClick={() => setOpen(true)} />
    {open && <AssessmentDialog ids={ids} close={() => setOpen(false)} />}
  </>
}
