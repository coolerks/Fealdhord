import { useUI } from '@/i18n'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useWorkspace } from '@/stores/workspace'
import type { ArchivesTab } from '@/stores/workspace'
import { ArchivedArticles } from './ArchivedArticles'
import { ArchivedConversations } from './ArchivedConversations'
import { ArchivedGroups } from './ArchivedGroups'

function isArchivesTab(value: string): value is ArchivesTab {
  return value === 'articles' || value === 'conversations' || value === 'groups'
}

export function ArchivesManager() {
  const uiText = useUI()
  const activeTab = useWorkspace(state => state.archivesTab)

  return (
    <Tabs
      value={activeTab}
      onValueChange={value => {
        if (isArchivesTab(value)) useWorkspace.setState({ archivesTab: value })
      }}
      className="space-y-4"
    >
      <TabsList aria-label={uiText('archiveTab_categories')}>
        <TabsTrigger value="articles">{uiText('menu_article')}</TabsTrigger>
        <TabsTrigger value="conversations">{uiText('common_conversation')}</TabsTrigger>
        <TabsTrigger value="groups">{uiText('group_list')}</TabsTrigger>
      </TabsList>
      <TabsContent value="articles" className="mt-0">
        {activeTab === 'articles' && <ArchivedArticles />}
      </TabsContent>
      <TabsContent value="conversations" className="mt-0">
        {activeTab === 'conversations' && <ArchivedConversations />}
      </TabsContent>
      <TabsContent value="groups" className="mt-0">
        {activeTab === 'groups' && <ArchivedGroups />}
      </TabsContent>
    </Tabs>
  )
}
