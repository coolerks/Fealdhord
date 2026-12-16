import { Events } from '@wailsio/runtime'
import * as updaterBinding from '../../bindings/github.com/coolerks/Fealdhord/internal/updater/service'
import type {
  ApplyResult,
  Channel,
  CheckResult,
  Config,
  DownloadResult,
  ProgressEvent,
  StatusSnapshot,
  UpdateInput,
} from '../../bindings/github.com/coolerks/Fealdhord/internal/updater/models'

export type {
  ApplyResult,
  Channel,
  CheckResult,
  Config,
  DownloadResult,
  ProgressEvent,
  StatusSnapshot,
  UpdateInput,
}

export const UPDATER_EVENT = 'fealdhord:updater'

/**
 * UpdaterClient 抽象软件更新传输层，便于后续在浏览器/自托管模式下替换为 HTTP 实现。
 */
export interface UpdaterClient {
  getStatus: () => Promise<StatusSnapshot>
  getConfig: () => Promise<Config>
  saveConfig: (input: UpdateInput) => Promise<Config>
  check: () => Promise<CheckResult>
  download: () => Promise<DownloadResult>
  cancelDownload: () => Promise<void>
  apply: () => Promise<ApplyResult>
  ignoreVersion: (version: string) => Promise<Config>
  onProgress: (listener: (event: ProgressEvent) => void) => () => void
}

export const updaterClient: UpdaterClient = {
  getStatus: () => updaterBinding.GetStatus(),
  getConfig: () => updaterBinding.GetConfig(),
  saveConfig: (input) => updaterBinding.SaveConfig(input),
  check: () => updaterBinding.Check(),
  download: () => updaterBinding.Download(),
  cancelDownload: () => updaterBinding.CancelDownload(),
  apply: () => updaterBinding.Apply(),
  ignoreVersion: (version) => updaterBinding.IgnoreVersion(version),
  onProgress: (listener) => {
    const off = Events.On(UPDATER_EVENT, (ev: { data?: ProgressEvent }) => {
      if (ev?.data) listener(ev.data)
    })
    return () => {
      if (typeof off === 'function') off()
    }
  },
}
