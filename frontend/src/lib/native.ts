import { webMode } from './access'
import { Application, Browser, Clipboard, Events, System, Window } from '@wailsio/runtime'
import '../../bindings/events'

export const native = {
  isWindows: () => !webMode && System.IsWindows(),
  isLinux: () => !webMode && System.IsLinux(),
  isMac: () => !webMode && System.IsMac(),
  onCommand: (listener: (id: string) => void) => Events.On('fealdhord:command', event => listener(event.data.id)),
  copy: (text: string) => webMode ? navigator.clipboard.writeText(text) : Clipboard.SetText(text),
  paste: () => webMode ? navigator.clipboard.readText() : Clipboard.Text(),
  close: () => Window.Close(),
  minimize: () => Window.Minimise(),
  isMaximized: () => Window.IsMaximised(),
  onMaximizeChange: (listener: (maximized: boolean) => void) => {
    const linux = System.IsLinux()
    const maximize = Events.On(linux ? Events.Types.Common.WindowMaximise : Events.Types.Windows.WindowMaximise, () => listener(true))
    const restore = Events.On(linux ? Events.Types.Common.WindowUnMaximise : Events.Types.Windows.WindowRestore, () => listener(false))
    return () => { maximize(); restore() }
  },
  maximize: () => Window.ToggleMaximise(),
  fullscreen: () => Window.ToggleFullscreen(),
  openURL: (url: string) => {
    if (!webMode) return Browser.OpenURL(url)
    if (/^https?:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer')
    return Promise.resolve()
  },
  openDevTools: () => Window.OpenDevTools(),
  quit: () => Application.Quit(),
}
