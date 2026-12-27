import { useUI } from '@/i18n'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FolderOpen, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { FieldError } from '@/components/ui/field'
import { notify } from '@/lib/notifications'
import { useWorkspace } from '@/stores/workspace'
import {
  DefaultWorkspaceDir,
  OpenDefaultWorkspaceDir,
  PickDefaultWorkspaceDir,
} from '../../../bindings/github.com/coolerks/Fealdhord/internal/chat/api'
import { SettingCard, SettingRow, SettingSection } from './settings-primitives'

const defaultWorkspaceDirQueryKey = ['chat', 'default-workspace-dir'] as const

export function ChatWorkspaceDirSetting() {
  const uiText = useUI()
  const client = useQueryClient()
  const preferences = useWorkspace(state => state.preferences)!
  const patch = useWorkspace(state => state.patch)

  const defaultWorkspaceDir = useQuery({
    queryKey: [...defaultWorkspaceDirQueryKey, preferences.chat_default_workspace_dir],
    queryFn: DefaultWorkspaceDir,
    retry: false,
  })
  const pickWorkspaceDir = useMutation({
    mutationFn: PickDefaultWorkspaceDir,
    onSuccess: selected => {
      if (selected) {
        patch({ chat_default_workspace_dir: selected })
        void client.invalidateQueries({ queryKey: defaultWorkspaceDirQueryKey })
      }
    },
  })
  const openWorkspaceDir = useMutation({
    mutationFn: OpenDefaultWorkspaceDir,
    onError: () => { void notify(uiText('workspaceDir_failed'), undefined, true) },
  })
  const customWorkspaceDir = preferences.chat_default_workspace_dir?.trim() ?? ''
  const displayedWorkspaceDir = customWorkspaceDir || defaultWorkspaceDir.data || '~/.Fealdhord/会话文件'

  return (
    <SettingSection title={uiText('workspaceDir_title')}>
      <SettingCard>
        <SettingRow className="flex-wrap gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm">{uiText('workspaceDir_default')}</div>
            <div className="mt-0.5 truncate text-xs text-muted-foreground" title={displayedWorkspaceDir}>
              {displayedWorkspaceDir}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pickWorkspaceDir.isPending}
              onClick={() => pickWorkspaceDir.mutate()}
            >
              {uiText('logView_choose')}
            </Button>
            <SimpleTooltip content={uiText('workspaceDir_open')}>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={openWorkspaceDir.isPending}
                onClick={() => openWorkspaceDir.mutate()}
                aria-label={uiText('workspaceDir_openDefault')}
              >
                <FolderOpen className="size-3.5" aria-hidden="true" />
                {uiText('logView_open')}
              </Button>
            </SimpleTooltip>
            {customWorkspaceDir && (
              <SimpleTooltip content={uiText('look_reset')}>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    patch({ chat_default_workspace_dir: '' })
                    void client.invalidateQueries({ queryKey: defaultWorkspaceDirQueryKey })
                  }}
                  aria-label={uiText('workspaceDir_reset')}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {uiText('look_reset')}
                </Button>
              </SimpleTooltip>
            )}
          </div>
        </SettingRow>
      </SettingCard>
      {pickWorkspaceDir.isError && <FieldError>{uiText('workspaceDir_pick')}</FieldError>}
    </SettingSection>
  )
}
