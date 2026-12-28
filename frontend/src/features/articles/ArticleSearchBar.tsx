import { useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Circle, Clock, Filter, Folder, RotateCcw, Rss, Search, Trash2, X } from 'lucide-react'
import { useUI } from '@/i18n'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { useNavigation } from '@/features/categories/use-navigation'
import { useWorkspace } from '@/stores/workspace'
import type { SearchTimeRange } from '@/stores/workspace'
import { clearSearchHistory, loadSearchHistory, pushSearchHistory, removeSearchHistory } from '@/lib/search-history'
import { cn } from '@/lib/utils'

type Props = {
  scopeTitle: string
}

export function ArticleSearchBar({ scopeTitle }: Props) {
  const t = useUI()
  const navigation = useNavigation()
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const preferences = useWorkspace(state => state.preferences)!
  const search = useWorkspace(state => state.search)
  const sort = useWorkspace(state => state.sort)
  const readFilter = useWorkspace(state => state.readFilter)
  const favoriteFilter = useWorkspace(state => state.favoriteFilter)
  const searchScopeOverride = useWorkspace(state => state.searchScopeOverride)
  const searchTimeRange = useWorkspace(state => state.searchTimeRange)
  const searchSourceFilter = useWorkspace(state => state.searchSourceFilter)
  const resetSearchFilters = useWorkspace(state => state.resetSearchFilters)

  const [history, setHistory] = useState<string[]>(() => loadSearchHistory())
  const [historyOpen, setHistoryOpen] = useState(false)
  const [activeHistoryIndex, setActiveHistoryIndex] = useState(-1)

  const trimmed = search.trim()
  const isSubScope = preferences.selected_scope !== 'all'
  const showHistory = historyOpen && trimmed === '' && history.length > 0

  // 定时把稳定的搜索词记入最近搜索
  useEffect(() => {
    if (!trimmed) return
    const timer = window.setTimeout(() => {
      setHistory(pushSearchHistory(trimmed))
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [trimmed])

  // 点击外部关闭历史浮层
  useEffect(() => {
    if (!historyOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setHistoryOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [historyOpen])

  const sourceOptions = useMemo(() => {
    const options: Array<{
      value: string
      label: string
      group?: string
      icon?: typeof Folder
      keywords?: string[]
    }> = [
      { value: '', label: t('search_sourceAll') },
    ]
    const categories = navigation.data?.categories ?? []
    for (const category of categories) {
      options.push({
        value: `category:${category.id}`,
        label: category.name,
        group: t('categories'),
        icon: Folder,
        keywords: [category.name, category.id],
      })
    }
    const feeds = navigation.data?.feeds ?? []
    for (const feed of feeds) {
      options.push({
        value: `feed:${feed.id}`,
        label: feed.title,
        group: t('feeds'),
        icon: Rss,
        keywords: [feed.title, feed.id],
      })
    }
    return options
  }, [navigation.data?.categories, navigation.data?.feeds, t])

  const sourceValue = searchSourceFilter ? `${searchSourceFilter.kind}:${searchSourceFilter.id}` : ''

  const timeOptions = useMemo(() => [
    { value: 'all', label: t('search_timeAll') },
    { value: 'today', label: t('search_timeToday') },
    { value: '7d', label: t('search_time7d') },
    { value: '30d', label: t('search_time30d') },
  ], [t])

  const sortOptions = useMemo(() => [
    { value: 'relevance', label: t('list_relevance') },
    { value: 'newest', label: t('list_newest') },
    { value: 'oldest', label: t('list_oldest') },
  ], [t])

  const hasCustomFilters =
    searchScopeOverride === 'all' ||
    searchTimeRange !== 'all' ||
    searchSourceFilter !== null ||
    readFilter !== 'all' ||
    favoriteFilter !== 'all'

  const closeSearch = () => {
    setHistoryOpen(false)
    useWorkspace.setState({
      search: '',
      searchOpen: false,
      searchScopeOverride: 'current',
      searchTimeRange: 'all',
      searchSourceFilter: null,
    })
  }

  const clearInput = () => {
    useWorkspace.setState({ search: '' })
    setActiveHistoryIndex(-1)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const applyHistoryItem = (item: string) => {
    useWorkspace.setState({ search: item })
    setHistory(pushSearchHistory(item))
    setHistoryOpen(false)
    setActiveHistoryIndex(-1)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const showSourceSelector = !isSubScope || searchScopeOverride === 'all' || searchSourceFilter !== null

  return (
    <div ref={containerRef} className="search-row">
      <div className="relative">
        <InputGroup>
          <InputGroupAddon>
            <AnimatedGlyph icon={Search} meaning="search" />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            id="article-search"
            aria-label={t('list_search')}
            aria-expanded={showHistory || undefined}
            aria-controls={showHistory ? 'article-search-history' : undefined}
            placeholder={t('list_placeholder')}
            maxLength={512}
            value={search}
            onFocus={() => {
              setHistory(loadSearchHistory())
              setHistoryOpen(true)
              setActiveHistoryIndex(-1)
            }}
            onChange={event => {
              useWorkspace.setState({ search: event.target.value })
              setActiveHistoryIndex(-1)
            }}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                if (showHistory) {
                  setHistoryOpen(false)
                  setActiveHistoryIndex(-1)
                  return
                }
                if (search.length > 0) {
                  clearInput()
                  return
                }
                closeSearch()
                return
              }
              if (showHistory) {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setActiveHistoryIndex(prev => (prev + 1) % history.length)
                  return
                }
                if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  setActiveHistoryIndex(prev => (prev <= 0 ? history.length - 1 : prev - 1))
                  return
                }
                if (event.key === 'Enter' && activeHistoryIndex >= 0 && history[activeHistoryIndex]) {
                  event.preventDefault()
                  applyHistoryItem(history[activeHistoryIndex])
                  return
                }
              }
              if (event.key === 'Enter' && trimmed) {
                setHistory(pushSearchHistory(trimmed))
                setHistoryOpen(false)
              }
            }}
          />
          <InputGroupAddon align="inline-end" className="gap-0.5">
            {search.length > 0 && (
              <SimpleTooltip content={t('search_clearInput')}>
                <InputGroupButton
                  aria-label={t('search_clearInput')}
                  size="icon-xs"
                  onClick={clearInput}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                </InputGroupButton>
              </SimpleTooltip>
            )}
            <SimpleTooltip content={t('search_close')}>
              <InputGroupButton
                aria-label={t('search_close')}
                size="icon-xs"
                onClick={closeSearch}
              >
                <AnimatedGlyph icon={X} meaning="x" />
              </InputGroupButton>
            </SimpleTooltip>
          </InputGroupAddon>
        </InputGroup>

        {showHistory && (
          <div
            id="article-search-history"
            role="listbox"
            aria-label={t('search_recent')}
            className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
          >
            <div className="flex items-center justify-between px-2 py-1 text-[11px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" aria-hidden="true" />
                {t('search_recent')}
              </span>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                onMouseDown={event => event.preventDefault()}
                onClick={() => {
                  setHistory(clearSearchHistory())
                  setHistoryOpen(false)
                }}
              >
                <Trash2 className="size-3" aria-hidden="true" />
                {t('search_clearHistory')}
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto">
              {history.map((item, idx) => (
                <div
                  key={item}
                  role="option"
                  aria-selected={idx === activeHistoryIndex}
                  className={cn(
                    'group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors',
                    idx === activeHistoryIndex ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
                  )}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => applyHistoryItem(item)}
                  >
                    <Search className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{item}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={t('search_removeHistory', { term: item })}
                    className="shrink-0 rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-background/80 hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
                    onMouseDown={event => event.preventDefault()}
                    onClick={event => {
                      event.stopPropagation()
                      setHistory(removeSearchHistory(item))
                    }}
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="search-filter-bar" role="toolbar" aria-label={t('list_more')}>
        {isSubScope && !searchSourceFilter && (
          searchScopeOverride === 'current' ? (
            <Button
              type="button"
              size="xs"
              variant="secondary"
              className="h-6 max-w-44 gap-1 rounded-full px-2 text-xs font-normal"
              title={t('search_expandAll')}
              onClick={() => useWorkspace.setState({ searchScopeOverride: 'all' })}
            >
              <Filter className="size-3 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{t('search_scopeOnly', { scope: scopeTitle })}</span>
              <X className="size-3 shrink-0 opacity-70" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              size="xs"
              variant="outline"
              className="h-6 gap-1 rounded-full px-2 text-xs font-normal text-muted-foreground"
              onClick={() => useWorkspace.setState({ searchScopeOverride: 'current', searchSourceFilter: null })}
            >
              <span>{t('search_scopeAll')}</span>
            </Button>
          )
        )}

        {showSourceSelector && sourceOptions.length > 1 && (
          <SearchableSelect
            label={t('search_sourceLabel')}
            value={sourceValue}
            options={sourceOptions}
            placeholder={t('search_sourceAll')}
            className={cn(
              'h-6 max-w-40 rounded-full px-2 text-xs font-normal',
              searchSourceFilter && 'border-primary/50 bg-primary/10 text-primary',
            )}
            onValueChange={value => {
              if (!value) {
                useWorkspace.setState({ searchSourceFilter: null })
                return
              }
              const sep = value.indexOf(':')
              if (sep <= 0) return
              const kind = value.slice(0, sep)
              const id = value.slice(sep + 1)
              if ((kind === 'feed' || kind === 'category') && id) {
                useWorkspace.setState({ searchSourceFilter: { kind, id } })
              }
            }}
          />
        )}

        <SearchableSelect
          label={t('search_timeLabel')}
          value={searchTimeRange}
          options={timeOptions}
          className={cn(
            'h-6 rounded-full px-2 text-xs font-normal',
            searchTimeRange !== 'all' && 'border-primary/50 bg-primary/10 text-primary',
          )}
          onValueChange={value => {
            if (value === 'all' || value === 'today' || value === '7d' || value === '30d') {
              useWorkspace.setState({ searchTimeRange: value as SearchTimeRange })
            }
          }}
        />

        <Button
          type="button"
          size="xs"
          variant={readFilter === 'unread' ? 'secondary' : 'outline'}
          aria-pressed={readFilter === 'unread'}
          className={cn(
            'h-6 gap-1 rounded-full px-2 text-xs font-normal',
            readFilter === 'unread' && 'border-primary/50 bg-primary/10 text-primary',
          )}
          onClick={() => useWorkspace.setState({ readFilter: readFilter === 'unread' ? 'all' : 'unread' })}
        >
          <Circle className="size-3" aria-hidden="true" />
          {t('list_unread')}
        </Button>

        <Button
          type="button"
          size="xs"
          variant={favoriteFilter === 'favorites' ? 'secondary' : 'outline'}
          aria-pressed={favoriteFilter === 'favorites'}
          className={cn(
            'h-6 gap-1 rounded-full px-2 text-xs font-normal',
            favoriteFilter === 'favorites' && 'border-primary/50 bg-primary/10 text-primary',
          )}
          onClick={() => useWorkspace.setState({ favoriteFilter: favoriteFilter === 'favorites' ? 'all' : 'favorites' })}
        >
          <Bookmark className="size-3" aria-hidden="true" />
          {t('list_onlyFavorites')}
        </Button>

        <SearchableSelect
          label={t('list_sort')}
          value={sort}
          options={sortOptions}
          className="h-6 rounded-full px-2 text-xs font-normal"
          onValueChange={value => {
            if (value === 'newest' || value === 'oldest' || value === 'relevance') {
              useWorkspace.setState({ sort: value })
            }
          }}
        />

        {hasCustomFilters && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="h-6 gap-1 rounded-full px-2 text-xs font-normal text-muted-foreground hover:text-foreground"
            onClick={resetSearchFilters}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            {t('search_resetFilters')}
          </Button>
        )}
      </div>
    </div>
  )
}
