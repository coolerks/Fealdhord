import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BackupRestoreSettings } from './BackupRestoreSettings'

vi.mock('../../../bindings/github.com/coolerks/Fealdhord/internal/backup/service', () => ({
  GetConfig: vi.fn().mockResolvedValue({
    device_id: 'dev-1',
    device_name: 'MacBook',
    local_restore_keep_count: 3,
    has_s3_secret: true,
    has_backup_password: false,
    keyring_available: true,
    s3: {
      enabled: false,
      endpoint: '',
      bucket: 'my-bucket',
      prefix: '',
      region: 'us-east-1',
      access_key: 'AKIA',
      path_style: false,
      schedule_time: '03:00',
      keep_count: 7,
      include_media: false,
      notify_on_failure: false,
    },
    status: {
      last_success_at: '2026-12-21T03:00:00Z',
      upload_status: 'succeeded',
      upload_message: '新备份已加密并上传至 S3',
      cleanup_status: 'failed',
      cleanup_message: '新备份已上传，旧备份未清理：AccessDenied',
    },
  }),
  ListRestoreBackups: vi.fn().mockResolvedValue([]),
  ExportLocal: vi.fn(),
  PickExportPath: vi.fn(),
  PickRestorePath: vi.fn(),
  PreviewLocalBackup: vi.fn(),
  RestoreLocalBackup: vi.fn(),
  PreviewRemoteBackup: vi.fn(),
  RestoreRemoteBackup: vi.fn(),
  RestartApp: vi.fn(),
  SaveConfig: vi.fn(),
  TestS3Connection: vi.fn(),
  RunS3BackupNow: vi.fn(),
  ListRemoteBackups: vi.fn(),
  DeleteRestoreBackup: vi.fn(),
  ClearRestoreBackups: vi.fn(),
}))

describe('BackupRestoreSettings', () => {
  it('未设置备份密码时禁用 S3 定时开关，并分离展示上传与清理状态', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <BackupRestoreSettings />
      </QueryClientProvider>,
    )

    expect(await screen.findByText(/新备份已加密并上传至 S3/)).toBeInTheDocument()
    const s3Switch = screen.getByLabelText('启用每日自动 S3 备份（强制加密）')
    expect(s3Switch).toBeDisabled()
    expect(screen.getByText(/新备份已上传，旧备份未清理/)).toBeInTheDocument()
    expect(screen.getByLabelText('接口地址')).toBeInTheDocument()
    expect(screen.getByLabelText('存储桶')).toBeInTheDocument()
    expect(screen.getByLabelText('前缀')).toBeInTheDocument()
    expect(screen.getByLabelText('区域')).toBeInTheDocument()
    expect(screen.getByLabelText('Access Key')).toBeInTheDocument()
    expect(screen.getByLabelText('Secret')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '虚拟域名' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '路径模式' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '访问方式说明' })).toBeInTheDocument()
  })
})
