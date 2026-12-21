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
import { useTracking } from '@/features/categories/tracking'

function IconMotionProvider({children}:{children:React.ReactNode}) {
  const preferences=useWorkspace(state=>state.preferences)
  const reduced=useMediaQuery('(prefers-reduced-motion: reduce)')
  return <IconMotionContext.Provider value={preferences?effectiveMotion(preferences,reduced):'off'}>{children}</IconMotionContext.Provider>
}

function PreferencesGate() {
  const preferences = useWorkspace(state => state.preferences)
  const initialize = useWorkspace(state => state.initialize)
  const query = useQuery({ queryKey: ['settings', 'preferences'], queryFn: preferencesAPI.get, staleTime: Infinity, retry: false })
  useEffect(() => { if (query.data && !useWorkspace.getState().preferences) initialize(query.data) }, [query.data, initialize])
  useEffect(() => {
    if (!preferences) return
    void hydrateOverviewPreferencesFromBackend((state) => {
      useTracking.setState(state as Partial<ReturnType<typeof useTracking.getState>>)
    })
  }, [preferences])
  useEffect(() => { if (!preferences?.developer_mode) unmountOpenUIDevtools() }, [preferences?.developer_mode])
  if (query.isError) return <main className="app-loading"><Empty><EmptyHeader><EmptyMedia variant="icon"><AnimatedGlyph icon={AlertCircle} meaning="badge-alert"/></EmptyMedia><EmptyTitle>暂时无法读取本地设置</EmptyTitle><EmptyDescription>请检查桌面服务和数据目录权限，然后重试。</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" onClick={() => { void query.refetch() }}>重新载入</Button></EmptyContent></Empty></main>
  if (!preferences) return <main className="app-loading" aria-label="正在恢复阅读空间"><Skeleton className="size-10" /><Skeleton className="h-4 w-36" /><span>正在恢复阅读空间…</span></main>
  if (isDemoMode()) {
    const widget = readDemoParams().widget
    if (widget) return <DemoWidgetView widget={widget} />
  }
  return <><DemoController /><Shell /></>
}

export default function App({ client }: { client?: QueryClient }) {
  const [defaultClient] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false }, mutations: { retry: false } } }))
  return <QueryClientProvider client={client ?? defaultClient}><TooltipProvider delayDuration={450}><IconMotionProvider><PreferencesGate /><AIApprovals /><Toaster timeout={5000} limit={3} /></IconMotionProvider></TooltipProvider></QueryClientProvider>
}
