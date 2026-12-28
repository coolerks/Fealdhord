import { useUI } from '@/i18n'
import type { Metadata } from '../../../bindings/github.com/coolerks/Fealdhord/internal/ai/models'
import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { SemanticButton } from '@/components/semantic-button'
import { Field, FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { FetchModels } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/api'
import type { Provider } from '../../../bindings/github.com/coolerks/Fealdhord/internal/aiconfig/models'

export function ModelCatalogField({ provider, value, excluded, disabled, onSelect }: {
  provider: Provider
  value: string
  excluded: string[]
  disabled: boolean
  onSelect: (id: string, name: string, metadata?: Metadata) => void
}) {
  const uiText = useUI()
  const catalog = useQuery({
    queryKey: ['ai-model-catalog', provider.id, provider.revision],
    queryFn: async ({ signal }) => {
      const request = FetchModels(provider.id)
      const cancel = () => { void request.cancel() }
      signal.addEventListener('abort', cancel, { once: true })
      if (signal.aborted) cancel()
      try {
        return await request
      } finally {
        signal.removeEventListener('abort', cancel)
      }
    },
    retry: false,
  })
  const items = (catalog.data ?? []).filter(item => !excluded.includes(item.id))
  return <Field>
    <div className="flex items-center gap-1">
      <FieldLabel htmlFor="ai-model-catalog">{uiText('catalogUI_models')}</FieldLabel>
      <SemanticButton icon={RefreshCw} meaning="refresh" label={uiText('catalogUI_refresh')}
        size="icon-xs" className="model-catalog-refresh"
        disabled={disabled || catalog.isFetching} aria-busy={catalog.isFetching}
        onClick={() => void catalog.refetch()} />
    </div>
    <SearchableSelect id="ai-model-catalog" label={uiText('catalogUI_models')} className="w-full"
      value={value} disabled={disabled || !items.length}
      placeholder={catalog.isFetching ? uiText('catalogUI_loading') : uiText('catalogUI_select')}
      options={items.map(item => ({
        value: item.id,
        label: item.displayName && item.displayName !== item.id ? `${item.displayName} · ${item.id}` : item.id,
      }))}
      onValueChange={id => {
        const item = items.find(entry => entry.id === id)
        if (item) onSelect(item.id, item.displayName, item.metadata)
      }} />
    {catalog.isError && <p role="status" className="text-muted-foreground">
      {String(catalog.error).includes('AuthenticationError') ? uiText('catalogUI_auth') : uiText('catalogUI_failed')}
    </p>}
    {catalog.isSuccess && !catalog.isFetching && !items.length &&
      <p role="status" className="text-muted-foreground">{uiText('catalogUI_empty')}</p>}
  </Field>
}
