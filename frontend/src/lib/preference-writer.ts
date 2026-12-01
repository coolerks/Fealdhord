import type { Preferences, Snapshot } from './preferences'
import { APIError } from './api'

type Edit = { patch: Partial<Preferences>; version: number }

// 串行写入最新状态；前一请求未结束时只保留最后一次用户编辑。
export class PreferenceWriter {
  private latest: Edit | null = null
  private inFlight: Edit | null = null
  private running = false
  constructor(
    private snapshot: Snapshot,
    private readonly update: (preferences: Preferences, revision: number) => Promise<Snapshot>,
    private readonly read: () => Promise<Snapshot>,
    private readonly saved: (snapshot: Snapshot, version: number) => void,
    private readonly failed: (error: unknown) => void,
  ) {}

  enqueue(patch: Partial<Preferences>, version: number) {
    this.latest = { patch: { ...this.latest?.patch, ...patch }, version }
    if (!this.running) void this.drain()
  }

  synchronize(snapshot: Snapshot): Snapshot | undefined {
    if (snapshot.revision <= this.snapshot.revision) return
    this.snapshot = snapshot
    return this.view()
  }

  private view(): Snapshot {
    return {
      ...this.snapshot,
      preferences: { ...this.snapshot.preferences, ...this.inFlight?.patch, ...this.latest?.patch },
    }
  }

  private async write(patch: Partial<Preferences>): Promise<Snapshot> {
    const update = () => this.update({ ...this.snapshot.preferences, ...patch }, this.snapshot.revision)
    try {
      return await update()
    } catch (error) {
      if (!(error instanceof APIError) || error.code !== 'Conflict') throw error
      this.synchronize(await this.read())
      return update()
    }
  }

  private async drain() {
    this.running = true
    try {
      while (this.latest) {
        const next: Edit = this.latest
        this.inFlight = next
        this.latest = null
        const saved = await this.write(next.patch)
        if (saved.revision > this.snapshot.revision) this.snapshot = saved
        this.inFlight = null
        this.saved(this.view(), next.version)
      }
    } catch (error) {
      const inFlight = this.inFlight
      if (inFlight) {
        this.latest = { patch: { ...inFlight.patch, ...this.latest?.patch }, version: this.latest?.version ?? inFlight.version }
      }
      this.inFlight = null
      this.failed(error)
    } finally {
      this.running = false
    }
  }
}
