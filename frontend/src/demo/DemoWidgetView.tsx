import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { ThemeRuntime } from '@/features/themes/ThemeRuntime'
import { Reader, ReaderEmpty } from '@/features/reader/Reader'
import { CategoryOverview } from '@/features/categories/CategoryOverview'
import { useNavigation } from '@/features/categories/use-navigation'
import { newTracking, useTracking } from '@/features/categories/tracking'
import { ArticleCollection } from '@/features/articles/ArticleCollection'
import { useLibraryQuery } from '@/features/articles/use-library-query'
import { Toolbar } from '@/app/Toolbar'
import { useWorkspace } from '@/stores/workspace'
import { effectiveMotion, useMediaQuery } from '@/lib/environment'
import { DURATION_NORMAL, EASE_STANDARD } from '@/lib/motion-tokens'
import { articleDetailCacheKey, libraryAnchorKey } from '@/lib/library-query'
import { libraryAPI } from '@/lib/library-api'
import { feedsQueryKey, rssAPI } from '@/lib/rss-api'
import { useReaderCodeTheme } from '@/features/reader/code-themes'
import { openGlobalConversation } from '@/features/chat/chat-scope'
import { DemoController } from './DemoController'
import { readDemoParams, type DemoScene } from './mode'

const TodayView = lazy(() => import('@/features/today/TodayView').then(m => ({ default: m.TodayView })))
const GlobalChat = lazy(() => import('@/features/chat/ChatDialog').then(m => ({ default: m.GlobalChat })))
const SettingsDialog = lazy(() => import('@/features/settings/SettingsDialog').then(m => ({ default: m.SettingsDialog })))
const NotesView = lazy(() => import('@/features/notes/NotesView').then(m => ({ default: m.NotesView })))

function noop() {}

function StandaloneReader({ articleId, onClose }: { articleId: string; onClose?: () => void }) {
  const preferences = useWorkspace(s => s.preferences)!
  const client = useQueryClient()
  const detail = useQuery({
    queryKey: articleDetailCacheKey(articleId),
    queryFn: () => libraryAPI.article(articleId),
    staleTime: 60_000,
    retry: false,
  })
  const article = detail.data ?? undefined

  const handleFavorite = useCallback((id: string) => {
    const current = detail.data
    void libraryAPI.setFavorite(id, !(current?.isFavorite)).then(() => {
      void client.invalidateQueries({ queryKey: articleDetailCacheKey(id) })
      void client.invalidateQueries({ queryKey: ['library'] })
    })
  }, [client, detail.data])

  const handleRead = useCallback((id: string) => {
    const current = detail.data
    void libraryAPI.setRead(id, !(current?.isRead)).then(() => {
      void client.invalidateQueries({ queryKey: articleDetailCacheKey(id) })
      void client.invalidateQueries({ queryKey: ['library'] })
    })
  }, [client, detail.data])

  if (!article) return <ReaderEmpty />
  return (
    <Reader
      article={article}
      preferences={preferences}
      overlay={Boolean(onClose)}
      trackingEnabled={false}
      onClose={onClose ?? noop}
      onFavorite={handleFavorite}
      onRead={handleRead}
      onAnchor={noop}
    />
  )
}

function StandaloneArticles({ onOpen }: { onOpen: (id: string) => void }) {
  const preferences = useWorkspace(s => s.preferences)!
  const client = useQueryClient()
  const library = useLibraryQuery()
  const queryKey = libraryAnchorKey(['library', library.request])
  const feeds = useQuery({
    queryKey: feedsQueryKey,
    queryFn: () => rssAPI.list(),
    staleTime: 60_000,
    retry: false,
  })
  const feedIcons = useMemo(
    () => new Map((feeds.data?.items ?? []).map(f => [f.id, f.icon_data])),
    [feeds.data],
  )

  const handleFavorite = useCallback((id: string) => {
    const target = library.articles.find(a => a.id === id)
    void libraryAPI.setFavorite(id, !(target?.isFavorite)).then(() => {
      void client.invalidateQueries({ queryKey: ['library'] })
    })
  }, [client, library.articles])

  const handleRead = useCallback((id: string) => {
    const target = library.articles.find(a => a.id === id)
    void libraryAPI.setRead(id, !(target?.isRead)).then(() => {
      void client.invalidateQueries({ queryKey: ['library'] })
    })
  }, [client, library.articles])

  return (
    <main className="reading-workspace workspace-mode-reading" aria-label="文章浏览">
      <div className="reading-workspace-body">
        <section className="article-pane relative" aria-label="文章列表">
          <Toolbar
            count={library.articles.length}
            overlay={false}
            hasSelection={false}
            shareDisabled={true}
            onShare={noop}
          />
          <ArticleCollection
            feedIcons={feedIcons}
            articles={library.articles}
            preferences={preferences}
            queryKey={queryKey}
            selectedID={preferences.selected_article_id}
            onOpen={onOpen}
            onFavorite={handleFavorite}
            onRead={handleRead}
            onAnchor={noop}
          />
        </section>
      </div>
    </main>
  )
}

function StandaloneCategory({ categoryId, onOpen }: { categoryId: string; onOpen: (id: string) => void }) {
  const navigation = useNavigation()
  const tracking = useTracking(s => s.entries[categoryId] ?? newTracking)
  const category = useMemo(() => {
    const found = navigation.data?.categories?.find(c => c.id === categoryId)
    if (found) return found
    return { id: categoryId, name: '工程与架构', description: '', revision: 0 }
  }, [navigation.data, categoryId])

  return (
    <main className="reading-workspace workspace-mode-reading" aria-label="分类概览">
      <div className="reading-workspace-body">
        <CategoryOverview category={category} config={tracking} open={onOpen} />
      </div>
    </main>
  )
}

export function DemoWidgetView({ widget }: { widget: DemoScene }) {
  const preferences = useWorkspace(s => s.preferences)!
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const mode = effectiveMotion(preferences, reduced)
  const codeTheme = useReaderCodeTheme(preferences.reader_code_theme, true)
  const params = useMemo(() => readDemoParams(), [])
  const [openedArticleId, setOpenedArticleId] = useState<string | null>(null)
  const settingsPresentation = useWorkspace(s => s.settingsPresentation)

  useLayoutEffect(() => {
    if (widget === 'settings') {
      const ws = useWorkspace.getState()
      ws.showSettings((params.settingsTab || 'appearance') as Parameters<typeof ws.showSettings>[0])
      useWorkspace.setState({ settingsPresentation: 'full' })
    } else if (widget === 'chat') {
      openGlobalConversation('conv-demo-1')
    }
  }, [widget, params.settingsTab])

  const openArticle = useCallback((id: string) => {
    setOpenedArticleId(id)
  }, [])

  return (
    <MotionConfig
      reducedMotion={mode === 'full' ? 'never' : 'always'}
      transition={{ duration: mode === 'off' ? 0 : mode === 'subtle' ? 0.1 : DURATION_NORMAL / 1000, ease: EASE_STANDARD }}
    >
      <ThemeRuntime />
      <DemoController />
      <div className="demo-widget-root" data-platform="mac" data-demo-widget={widget}>
        {openedArticleId && widget !== 'reader' ? (
          <main className="reading-workspace workspace-mode-reading" aria-label="文章阅读">
            <div className="reading-workspace-body">
              <StandaloneReader articleId={openedArticleId} onClose={() => setOpenedArticleId(null)} />
            </div>
          </main>
        ) : widget === 'today' ? (
          <main className="reading-workspace workspace-mode-reading" aria-label="今天">
            <div className="reading-workspace-body">
              <Suspense fallback={null}>
                <TodayView openArticle={openArticle} />
              </Suspense>
            </div>
          </main>
        ) : widget === 'reader' ? (
          <main className="reading-workspace workspace-mode-reading" aria-label="阅读器">
            <div className="reading-workspace-body">
              <StandaloneReader articleId={params.articleId} />
            </div>
          </main>
        ) : widget === 'category' ? (
          <StandaloneCategory categoryId={params.categoryId} onOpen={openArticle} />
        ) : widget === 'articles' ? (
          <StandaloneArticles onOpen={openArticle} />
        ) : widget === 'chat' ? (
          <Suspense fallback={null}>
            <GlobalChat
              sidebar={null}
              collapsed={true}
              theme={codeTheme}
              motionMode={mode}
              onReady={noop}
              suspended={false}
              active={true}
            />
          </Suspense>
        ) : widget === 'settings' ? (
          settingsPresentation === 'full' ? (
            <Suspense fallback={null}>
              <SettingsDialog sidebar={null} motionMode={mode} />
            </Suspense>
          ) : null
        ) : (
          <main className="reading-workspace workspace-mode-reading" aria-label="笔记">
            <div className="reading-workspace-body">
              <Suspense fallback={null}>
                <NotesView onOpenArticle={openArticle} />
              </Suspense>
            </div>
          </main>
        )}
      </div>
    </MotionConfig>
  )
}
