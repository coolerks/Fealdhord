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
    onError: () => { void notify('无法打开会话文件目录', undefined, true) },
  })
  const customWorkspaceDir = preferences.chat_default_workspace_dir?.trim() ?? ''
  const displayedWorkspaceDir = customWorkspaceDir || defaultWorkspaceDir.data || '~/.Fealdhord/会话文件'

  return (
    <SettingSection title="会话文件">
      <SettingCard>
        <SettingRow className="flex-wrap gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm">默认会话文件目录</div>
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
              选择目录
            </Button>
            <SimpleTooltip content="打开目录">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={openWorkspaceDir.isPending}
                onClick={() => openWorkspaceDir.mutate()}
                aria-label="打开默认会话文件目录"
              >
                <FolderOpen className="size-3.5" aria-hidden="true" />
                打开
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
                  aria-label="恢复默认会话文件目录"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {uiText('look_reset')}
                </Button>
              </SimpleTooltip>
            )}
          </div>
        </SettingRow>
      </SettingCard>
      {pickWorkspaceDir.isError && <FieldError>无法选择目录，请重试。</FieldError>}
    </SettingSection>
  )
}
