import { useUI } from '@/i18n'
import { useQuery } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/components/ui/toast-manager'
import { desktopAPI } from '@/lib/api'
import { native } from '@/lib/native'
import { notify } from '@/lib/notifications'
import { useWorkspace } from '@/stores/workspace'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'
import { UpdateSection } from './UpdateSection'
import appIcon from '../../../../build/appicon.png'

const sourceURL = 'https://github.com/coolerks/Fealdhord'
const websiteURL = 'https://fealdhord.vercel.app'

export function AboutPanel({ developerMode, onDeveloperModeChange }: {
  developerMode: boolean
  onDeveloperModeChange: (enabled: boolean) => void
}) {
  const uiText = useUI()
  const info = useQuery({ queryKey: ['desktop-info'], queryFn: desktopAPI.info, staleTime: Infinity, retry: false })

  function copyVersion() {
    const label = [info.data?.name ?? uiText('menu_product'), info.data?.version].filter(Boolean).join(' ')
    void native.copy(label).then(() => {
      toast.add({ title: uiText('aboutUI_copied'), description: label })
    }).catch(() => {
      toast.add({ title: uiText('aboutUI_copyError'), type: 'error' })
    })
  }

  return <div className="space-y-6">
    <SettingCard divided={false} className="flex flex-col items-center gap-1.5 px-4 py-7 text-center">
      <img src={appIcon} alt="" className="size-20" />
      <h2 className="mt-1 text-lg font-semibold tracking-[-0.02em]">{info.data?.name ?? uiText('menu_product')}</h2>
      {info.data && <p className="text-xs text-muted-foreground tabular-nums">{info.data.version}</p>}
      {info.isError && <Button variant="ghost" size="sm" onClick={() => { void info.refetch() }}>{uiText('aboutUI_retry')}</Button>}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={websiteURL} data-animated-trigger onClick={event => {
            event.preventDefault()
            void native.openURL(websiteURL).catch(() => { void notify(uiText('aboutUI_siteError'), undefined, true) })
          }}>
            <AnimatedGlyph meaning="external-link" />{uiText('aboutUI_site')}
          </a>
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={sourceURL} data-animated-trigger onClick={event => {
            event.preventDefault()
            void native.openURL(sourceURL).catch(() => { void notify(uiText('aboutUI_sourceError'), undefined, true) })
          }}>
            <AnimatedGlyph meaning="external-link" />{uiText('aboutUI_source')}
          </a>
        </Button>
        {info.data && (
          <Button type="button" variant="outline" size="sm" onClick={copyVersion}>
            <AnimatedGlyph meaning="copy" />{uiText('aboutUI_copy')}
          </Button>
        )}
      </div>
    </SettingCard>

    <UpdateSection />

    <SettingSection title={uiText('aboutUI_support')}>
      <SettingCard>
        <SettingRow settingId="about:onboarding">
          <span className="text-[13px]">{uiText('onboarding_title')}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => useWorkspace.getState().openOnboarding()}>
            <AnimatedGlyph meaning="sparkles" />{uiText('onboarding_reopen')}
          </Button>
        </SettingRow>
        <SettingRow>
          <span className="text-[13px]">{uiText('common_diagnostics')}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => useWorkspace.setState({ diagnosticsOpen: true })}>
            <AnimatedGlyph meaning="activity" />{uiText('aboutUI_diagnose')}
          </Button>
        </SettingRow>
        <SettingRow>
          <FieldLabel htmlFor="developer-mode" className="font-normal">{uiText('aboutUI_developer')}</FieldLabel>
          <Switch id="developer-mode" checked={developerMode} onCheckedChange={onDeveloperModeChange} />
        </SettingRow>
      </SettingCard>
    </SettingSection>
  </div>
}
