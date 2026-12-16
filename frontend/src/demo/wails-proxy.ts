import * as RealRuntime from '@wailsio/runtime-real'
import { dispatchDemoCall, emitDemoEvent, onDemoEvent } from './demo-runtime'
import { isDemoMode } from './mode'

export * from '@wailsio/runtime-real'

function makeCancellable<T>(promise: Promise<T>) {
  const p = promise as Promise<T> & { cancel: () => void }
  p.cancel = () => {}
  return p
}

export const Call = {
  ...RealRuntime.Call,
  ByID<T = unknown>(id: number, ...args: unknown[]) {
    if (isDemoMode()) {
      return makeCancellable(dispatchDemoCall(id, ...args) as Promise<T>)
    }
    return RealRuntime.Call.ByID(id, ...args)
  },
  ByName<T = unknown>(name: string, ...args: unknown[]) {
    if (isDemoMode()) {
      return makeCancellable(Promise.resolve(null as T))
    }
    return RealRuntime.Call.ByName(name, ...args)
  },
}

export const Events = {
  ...RealRuntime.Events,
  On(
    name: Parameters<typeof RealRuntime.Events.On>[0],
    callback: Parameters<typeof RealRuntime.Events.On>[1],
  ) {
    if (isDemoMode()) {
      return onDemoEvent(name, callback as unknown as (event: { name: string; data: unknown }) => void)
    }
    return RealRuntime.Events.On(name, callback)
  },
  Emit(name: string, data?: unknown) {
    if (isDemoMode()) {
      emitDemoEvent(name, data)
      return makeCancellable(Promise.resolve())
    }
    return RealRuntime.Events.Emit(name, data as never)
  },
}

export const Browser = {
  ...RealRuntime.Browser,
  OpenURL(url: string) {
    if (isDemoMode()) {
      if (typeof window !== 'undefined' && /^https?:\/\//i.test(url)) {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
      return makeCancellable(Promise.resolve())
    }
    return RealRuntime.Browser.OpenURL(url)
  },
}

export const Clipboard = {
  ...RealRuntime.Clipboard,
  SetText(text: string) {
    if (isDemoMode()) {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        void navigator.clipboard.writeText(text).catch(() => {})
      }
      return makeCancellable(Promise.resolve())
    }
    return RealRuntime.Clipboard.SetText(text)
  },
}

export const System = {
  ...RealRuntime.System,
  IsMac() {
    if (isDemoMode()) return true
    return RealRuntime.System.IsMac()
  },
  IsWindows() {
    if (isDemoMode()) return false
    return RealRuntime.System.IsWindows()
  },
  IsLinux() {
    if (isDemoMode()) return false
    return RealRuntime.System.IsLinux()
  },
}
