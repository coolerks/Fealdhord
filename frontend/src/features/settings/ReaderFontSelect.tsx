import { useUI } from '@/i18n'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { BUILTIN_READER_FONTS, resolveReaderFontCSS } from '@/features/reader/reader-font'
import { preferencesAPI, type SystemFont } from '@/lib/preferences'

function fontOption(value: string, label: string, keywords: readonly string[]) {
  const fontFamily = resolveReaderFontCSS(value)
  return { value, label, keywords, labelStyle: fontFamily ? { fontFamily } : undefined }
}

const builtinNames = new Set(BUILTIN_READER_FONTS.map(option => option.value.toLowerCase()))

function systemFontOption(font: SystemFont) {
  const display = font.displayName && font.displayName !== font.family ? font.displayName : undefined
  const label = display ? `${display}（${font.family}）` : font.family
  const names = [font.family, ...(display ? [display] : []), ...(font.aliases ?? [])]
  return fontOption(font.family, label, names)
}

export function ReaderFontSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useUI()
  const builtin = BUILTIN_READER_FONTS.map(option => fontOption(option.value, t(`font_${option.value}`), option.keywords))
  const systemFonts = useQuery({
    queryKey: ['settings', 'system-fonts'],
    queryFn: ({ signal }) => preferencesAPI.listSystemFonts(signal),
    staleTime: 5 * 60_000,
    retry: false,
  })
  const installed = useMemo(() => (systemFonts.data ?? [])
    .filter(font => font.family && !builtinNames.has(font.family.toLowerCase()))
    .map(systemFontOption), [systemFonts.data])

  const current = value.trim() || 'default'
  const name = current.toLowerCase()
  const exact = [...builtin, ...installed].find(option => option.value.toLowerCase() === name)
  const aliases = exact ? [] : installed.filter(option => option.keywords.some(keyword => keyword.toLowerCase() === name))
  const selected = exact ?? (aliases.length === 1 ? aliases[0] : undefined)
  const missing = systemFonts.isSuccess && !systemFonts.isFetching && aliases.length === 0
  const options = selected ? [...builtin, ...installed]
    : [...builtin, fontOption(current, missing ? t('font_missing', {name:current}) : current, [current]), ...installed]

  return (
    <div className="flex flex-col items-end gap-1">
      <SearchableSelect
        id="reader-font"
        label={t('layout_font')}
        className="w-60"
        alwaysShowSearch
        value={selected?.value ?? current}
        options={options}
        onValueChange={onChange}
        placeholder={t('font_choose')}
      />
      {systemFonts.isPending && <span role="status" className="text-xs text-muted-foreground">{t('font_loading')}</span>}
      {systemFonts.isError && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span role="status">{t('font_error')}</span>
          <Button type="button" size="xs" variant="ghost" disabled={systemFonts.isFetching}
            onClick={() => { void systemFonts.refetch() }}>{t('reader_retry')}</Button>
        </div>
      )}
    </div>
  )
}
