import { useUI } from '@/i18n'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { ChoiceTabs } from '@/components/ui/choice-tabs'
import { FieldLabel } from '@/components/ui/field'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { TabsTrigger } from '@/components/ui/tabs'
import { ReaderFontSelect } from '@/features/settings/ReaderFontSelect'
import { SettingCard, SettingRow, SettingSection } from '@/features/settings/settings-primitives'
import { TODAY_STYLES } from '@/features/today/today-types'
import { resolveReaderFontCSS } from '@/features/reader/reader-font'
import { useWorkspace } from '@/stores/workspace'

export function OnboardingReadingStep() {
  const uiText = useUI()
  const preferences = useWorkspace(state => state.preferences)
  const patch = useWorkspace(state => state.patch)

  if (!preferences) return null

  const translationDisplay = preferences.reader_translation_display || 'bilingual'
  const fontSize = preferences.reader_font_size || 17
  const fontFamily = resolveReaderFontCSS(preferences.reader_font_family || 'default')

  return (
    <div className="space-y-5">
      <SettingCard divided={false} className="bg-muted/25 px-4 py-3.5">
        <p className="mb-2 text-[11px] font-medium text-muted-foreground">{uiText('onboarding_readingPreviewTitle')}</p>
        <div style={{ fontFamily, fontSize: `${fontSize}px`, lineHeight: 1.65 }} className="space-y-1.5">
          {translationDisplay !== 'translated' && (
            <p className="text-foreground">{uiText('onboarding_readingPreviewOriginal')}</p>
          )}
          {translationDisplay !== 'original' && (
            <p className={translationDisplay === 'bilingual' ? 'text-muted-foreground' : 'text-foreground'}>
              {uiText('onboarding_readingPreviewTranslated')}
            </p>
          )}
        </div>
      </SettingCard>

      <SettingSection title={uiText('onboarding_readingGroupStartup')}>
        <SettingCard>
          <SettingRow>
            <FieldLabel htmlFor="ob-startup-scope" className="font-normal">{uiText('layout_initial')}</FieldLabel>
            <SearchableSelect
              id="ob-startup-scope"
              label={uiText('layout_initial')}
              className="min-w-44"
              value={preferences.default_startup_scope || ''}
              options={[
                { value: '', label: uiText('layout_restore') },
                { value: 'today', label: uiText('layout_today') },
                { value: 'all', label: uiText('cmd_all') },
                { value: 'unread', label: uiText('unread') },
                { value: 'featured', label: uiText('nav_featured') },
              ]}
              onValueChange={value => patch({ default_startup_scope: value })}
            />
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="ob-today-style" className="font-normal">{uiText('layout_style')}</FieldLabel>
            <SearchableSelect
              id="ob-today-style"
              label={uiText('layout_style')}
              className="min-w-44"
              value={preferences.today_style || 'bento'}
              options={TODAY_STYLES.map(s => ({ value: s.id, label: uiText(`layout_${s.id}`), description: uiText(`font_${s.id}`) }))}
              onValueChange={value => patch({ today_style: value })}
            />
          </SettingRow>
          <SettingRow>
            <FieldLabel id="ob-article-view-label" className="font-normal">{uiText('layout_view')}</FieldLabel>
            <ChoiceTabs
              aria-labelledby="ob-article-view-label"
              value={preferences.article_view_mode}
              onValueChange={value => patch({ article_view_mode: value })}
            >
              <TabsTrigger value="list"><AnimatedGlyph meaning="list" />{uiText('layout_list')}</TabsTrigger>
              <TabsTrigger value="masonry"><AnimatedGlyph meaning="grid" />{uiText('layout_masonry')}</TabsTrigger>
            </ChoiceTabs>
          </SettingRow>
          <SettingRow>
            <FieldLabel id="ob-list-density-label" className="font-normal">{uiText('layout_density')}</FieldLabel>
            <ChoiceTabs
              aria-labelledby="ob-list-density-label"
              value={preferences.list_density}
              onValueChange={value => patch({ list_density: value })}
            >
              <TabsTrigger value="compact"><AnimatedGlyph meaning="minimize" />{uiText('look_compact')}</TabsTrigger>
              <TabsTrigger value="comfortable"><AnimatedGlyph meaning="maximize" />{uiText('layout_comfortable')}</TabsTrigger>
            </ChoiceTabs>
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="ob-list-show-translated" className="font-normal">{uiText('layout_show')}</FieldLabel>
            <Switch
              id="ob-list-show-translated"
              checked={preferences.list_show_translated}
              onCheckedChange={value => patch({ list_show_translated: value })}
            />
          </SettingRow>
        </SettingCard>
      </SettingSection>

      <SettingSection title={uiText('onboarding_readingGroupReader')}>
        <SettingCard>
          <SettingRow>
            <FieldLabel id="ob-reader-layout-label" className="font-normal">{uiText('layout_layout')}</FieldLabel>
            <ChoiceTabs
              aria-labelledby="ob-reader-layout-label"
              value={preferences.reader_layout === 'fill' ? 'fill' : 'drawer'}
              onValueChange={value => patch({ reader_layout: value })}
            >
              <TabsTrigger value="fill"><AnimatedGlyph meaning="maximize" />{uiText('layout_fill')}</TabsTrigger>
              <TabsTrigger value="drawer"><AnimatedGlyph meaning="panel-right-open" />{uiText('layout_drawer')}</TabsTrigger>
            </ChoiceTabs>
          </SettingRow>
          <SettingRow>
            <FieldLabel id="ob-reader-open-mode-label" className="font-normal">{uiText('layout_click')}</FieldLabel>
            <ChoiceTabs
              aria-labelledby="ob-reader-open-mode-label"
              value={preferences.reader_open_mode}
              onValueChange={value => patch({ reader_open_mode: value })}
            >
              <TabsTrigger value="feed"><AnimatedGlyph meaning="book-text" />{uiText('action_feed')}</TabsTrigger>
              <TabsTrigger value="full"><AnimatedGlyph meaning="scan-text" />{uiText('action_reader')}</TabsTrigger>
            </ChoiceTabs>
          </SettingRow>
          <SettingRow>
            <FieldLabel id="ob-reader-translation-label" className="font-normal">{uiText('tools_mode')}</FieldLabel>
            <ChoiceTabs
              aria-labelledby="ob-reader-translation-label"
              value={translationDisplay}
              onValueChange={value => patch({ reader_translation_display: value })}
            >
              <TabsTrigger value="bilingual"><AnimatedGlyph meaning="languages" />{uiText('tools_bilingual')}</TabsTrigger>
              <TabsTrigger value="translated"><AnimatedGlyph meaning="book-text" />{uiText('layout_translation')}</TabsTrigger>
              <TabsTrigger value="original"><AnimatedGlyph meaning="book" />{uiText('layout_source')}</TabsTrigger>
            </ChoiceTabs>
          </SettingRow>
          <SettingRow>
            <FieldLabel htmlFor="ob-reader-font" className="font-normal">{uiText('layout_font')}</FieldLabel>
            <ReaderFontSelect
              value={preferences.reader_font_family || 'default'}
              onChange={value => patch({ reader_font_family: value })}
            />
          </SettingRow>
          <div className="space-y-2.5 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel id="ob-reader-font-size" className="font-normal">{uiText('layout_size')}</FieldLabel>
              <span className="range-value text-xs tabular-nums">{fontSize}px</span>
            </div>
            <Slider
              min={14}
              max={24}
              step={1}
              value={[fontSize]}
              thumbProps={{ 'aria-labelledby': 'ob-reader-font-size', 'aria-valuetext': `${fontSize} px` }}
              onValueChange={([next]) => { if (Number.isFinite(next)) patch({ reader_font_size: next }) }}
            />
          </div>
        </SettingCard>
      </SettingSection>
    </div>
  )
}
