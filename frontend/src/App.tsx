import { useUI } from '@/i18n'
import { useLocale } from '@/i18n'
import { webMode } from '@/lib/access'
import { AIApprovals } from '@/features/chat/AIApprovals'
import { Toaster } from '@/components/ui/toast'
import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { AlertCircle } from 'lucide-react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Button } from '@/components/ui/button'
import { preferencesAPI } from '@/lib/preferences'
import { useWorkspace } from '@/stores/workspace'
import { IconMotionContext } from '@/components/animated-glyph'
import { effectiveMotion, useMediaQuery } from '@/lib/environment'
import { Shell } from '@/app/Shell'
import { DemoController } from '@/demo/DemoController'
import { DemoWidgetView } from '@/demo/DemoWidgetView'
import { isDemoMode, readDemoParams } from '@/demo/mode'
import { unmountOpenUIDevtools } from '@/features/chat/openui/devtools'
import { hydrateOverviewPreferencesFromBackend } from '@/features/categories/overview-prefs-sync'
import { defaults as defaultTrackingGlobals, useTracking } from '@/features/categories/tracking'
import { Events } from '@wailsio/runtime'
import { toast } from '@/components/ui/toast-manager'

function IconMotionProvider({children}:{children:React.ReactNode}) {
  const preferences=useWorkspace(state=>state.preferences)
  const reduced=useMediaQuery('(prefers-reduced-motion: reduce)')
  return <IconMotionContext.Provider value={preferences?effectiveMotion(preferences,reduced):'off'}>{children}</IconMotionContext.Provider>
}

const startupMessages = new Map<string, Parameters<ReturnType<typeof useUI>>[0]>([
  ['StartupLocked', 'startupLocked'],
  ['StartupNewer', 'startupNewer'],
  ['StartupBackup', 'startupBackup'],
  ['StartupMigration', 'startupMigration'],
  ['StartupIntegrity', 'startupIntegrity'],
  ['StartupOpen', 'startupOpen'],
] as const)

function StartupRetry() {
  const t = useUI()
  const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle')
  useEffect(() => {
    if (state !== 'pending') return
    const off = Events.On('fealdhord:retry-startup-failed', () => setState('failed'))
    const timeout = window.setTimeout(() => setState('failed'), 10000)
    void Events.Emit('fealdhord:retry-startup').catch(() => setState('failed'))
    return () => { off(); window.clearTimeout(timeout) }
  }, [state])
  return <>
    <Button variant="outline" disabled={state === 'pending'} onClick={() => setState('pending')}>{t('startupRestart')}</Button>
    {state === 'failed' && <p role="alert">{t('backupUI_manualRestart')}</p>}
  </>
}

function PreferencesGate() {
  const uiText = useUI()
  const locale = useLocale()
  useEffect(() => {
    if (webMode || isDemoMode() || import.meta.env.MODE === 'test') return
    void Events.Emit('fealdhord:ui-language', locale).catch(() => console.warn('Desktop menu language update failed'))
  }, [locale])
  const preferences = useWorkspace(state => state.preferences)
  const initialize = useWorkspace(state => state.initialize)
  const query = useQuery({ queryKey: ['settings', 'preferences'], queryFn: preferencesAPI.get, staleTime: Infinity, retry: false })
  useEffect(() => { if (query.data && !useWorkspace.getState().preferences) initialize(query.data) }, [query.data, initialize])
  useEffect(() => {
    if (!preferences) return
    void hydrateOverviewPreferencesFromBackend((state) => {
      if (state) {
        useTracking.setState(state as Partial<ReturnType<typeof useTracking.getState>>)
      } else {
        useTracking.setState({ global: defaultTrackingGlobals, landing: 'overview', entries: {} })
      }
    })
  }, [preferences])
  useEffect(() => {
    if (isDemoMode()) return
    const off = Events.On('fealdhord:backup-notice', () => {
      toast.add({
        title: uiText('shell_backup'),
        description: uiText('shell_help'),
        type: 'warning',
        actionProps: {
          children: uiText('shell_viewBackup'),
          onClick: () => useWorkspace.getState().showSettings('backup'),
        },
      })
    })
    return () => { off() }
  }, [uiText])
  useEffect(() => { if (!preferences?.developer_mode) unmountOpenUIDevtools() }, [preferences?.developer_mode])
  if (query.isError) {
    const code = query.error && 'code' in query.error ? query.error.code : undefined
    const message = typeof code === 'string' && !webMode ? startupMessages.get(code) : undefined
    return <main className="app-loading"><Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon"><AnimatedGlyph icon={AlertCircle} meaning="badge-alert"/></EmptyMedia>
        <EmptyTitle>{uiText('shell_settings')}</EmptyTitle>
        <EmptyDescription>{uiText(message ?? 'shell_permissions')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {message ? <StartupRetry /> : <Button variant="outline" onClick={() => { void query.refetch() }}>{uiText('font_reload')}</Button>}
      </EmptyContent>
    </Empty></main>
  }
  if (!preferences) return <main className="app-loading" aria-label={uiText('shell_loading')}><Skeleton className="size-10" /><Skeleton className="h-4 w-36" /><span>{uiText('shell_loading')}…</span></main>
  if (isDemoMode()) {
    const widget = readDemoParams().widget
    if (widget) return <DemoWidgetView widget={widget} />
  }
  return <><DemoController /><Shell /></>
}

export default function App({ client }: { client?: QueryClient }) {
  const [defaultClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false }, mutations: { retry: false } } }))
  return <QueryClientProvider client={client ?? defaultClient}><TooltipProvider delayDuration={450}><IconMotionProvider><PreferencesGate />{!webMode && <AIApprovals />}<Toaster timeout={5000} limit={3} /></IconMotionProvider></TooltipProvider></QueryClientProvider>
}
