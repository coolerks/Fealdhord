import { useLocale, useUI } from '@/i18n'
import { useQuery } from '@tanstack/react-query'
import { AudioLines, Bot, FileText, Film, Image, TextCursor } from 'lucide-react'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { BrandIcon } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import type { Metadata } from '../../../bindings/github.com/coolerks/Fealdhord/internal/ai/models'

export function ModelBrand({ brand, override }: { brand?: string; override?: string }) {
  const selected = override === 'none' ? undefined : override || brand
  const icon = useQuery({ queryKey: ['ai-brand', selected], queryFn: () => BrandIcon(selected ?? ''), enabled: Boolean(selected), staleTime: Infinity, retry: false, retryOnMount: false })
  return icon.data ? <img alt="" className="size-4 shrink-0 object-contain dark:brightness-0 dark:invert" src={icon.data} /> : <Bot aria-hidden className="size-4 shrink-0 text-muted-foreground" />
}

function useModalities() {
  const uiText = useUI()
  return {
    text: [TextCursor, uiText('catalogUI_text')], image: [Image, uiText('shell_image')], audio: [AudioLines, uiText('catalogUI_audio')],
    video: [Film, uiText('catalogUI_video')], pdf: [FileText, 'PDF'],
  } as const
}

export function ModelCapabilities({ metadata }: { metadata?: Metadata }) {
  const locale = useLocale()
  const uiText = useUI()
  const modalities = useModalities()
  const compactNumber = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  return <>
    {metadata?.modalities?.map(input => {
      const [Icon, label] = modalities[input as keyof typeof modalities] ?? [FileText, input]
      return <span key={input} role="img" aria-label={label}><Icon className="size-3.5" /></span>
    })}
    {metadata?.context ? <span className="whitespace-nowrap">{uiText('catalogUI_context', { n: compactNumber.format(metadata.context) })}</span> : null}
  </>
}

export function ModelDetails({ metadata, providerName }: { metadata?: Metadata; providerName?: string }) {
  const uiText = useUI()
  const locale = useLocale()
  const modalities = useModalities()
  if (!metadata && !providerName) return null
  const price = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 })
  const inputPrice = metadata?.promptPrice
  const outputPrice = metadata?.completionPrice
  const hasPrices = inputPrice != null || outputPrice != null
  return <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-xs">
    {providerName && <><dt className="text-muted-foreground">{uiText('common_provider')}</dt><dd className="text-right">{providerName}</dd></>}
    {metadata?.modalities?.length ? <><dt className="text-muted-foreground">{uiText('catalogUI_inputs')}</dt>
      <dd className="text-right">{new Intl.ListFormat(locale, { type: 'unit' }).format(metadata.modalities.map(input => modalities[input as keyof typeof modalities]?.[1] ?? input))}</dd></> : null}
    {metadata?.context ? <><dt className="text-muted-foreground">{uiText('catalogUI_window')}</dt><dd className="text-right tabular-nums">{metadata.context.toLocaleString(locale)}</dd></> : null}
    {metadata?.outputLimit ? <><dt className="text-muted-foreground">{uiText('catalogUI_limit')}</dt><dd className="text-right tabular-nums">{metadata.outputLimit.toLocaleString(locale)}</dd></> : null}
    {hasPrices && <>
      <dt className="col-span-2 text-muted-foreground">{uiText(metadata?.referencePrice ? 'catalogUI_reference' : 'catalogUI_price')}</dt>
      {inputPrice != null && <><dt className="text-muted-foreground">{uiText('distribution_input')}</dt><dd className="text-right tabular-nums">{price.format(inputPrice)}</dd></>}
      {outputPrice != null && <><dt className="text-muted-foreground">{uiText('distribution_output')}</dt><dd className="text-right tabular-nums">{price.format(outputPrice)}</dd></>}
    </>}
    {metadata?.source && <><dt className="text-muted-foreground">{uiText('catalogUI_source')}</dt>
      <SimpleTooltip content={metadata.updatedAt ? new Date(metadata.updatedAt).toLocaleString(locale) : undefined}>
        <dd className="text-right">{metadata.source === '手动' ? uiText('track_manual') : metadata.source}</dd>
      </SimpleTooltip>
    </>}
  </dl>
}
