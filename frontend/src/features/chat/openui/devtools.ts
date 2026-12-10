const AUTO_MOUNT_FLAG = Symbol.for('openui.devtools.autoMount')

let unmountCurrent: (() => void) | null = null

export function disableAutoOpenUIDevtools() {
  ;(globalThis as Record<symbol, unknown>)[AUTO_MOUNT_FLAG] = true
}

export function isOpenUIDevtoolsMounted() {
  return unmountCurrent !== null
}

export function unmountOpenUIDevtools() {
  if (!unmountCurrent) return
  try {
    unmountCurrent()
  } finally {
    unmountCurrent = null
  }
}

export async function toggleOpenUIDevtools(): Promise<boolean> {
  disableAutoOpenUIDevtools()
  if (unmountCurrent) {
    unmountOpenUIDevtools()
    return false
  }
  if (typeof document === 'undefined' || !document.body) return false
  const [{ OpenUIDevtools }, React, ReactDOMClient] = await Promise.all([
    import('@openuidev/devtools'),
    import('react'),
    import('react-dom/client'),
  ])
  if (unmountCurrent) return true
  const host = document.createElement('div')
  host.setAttribute('data-openui-devtools-host', '')
  document.body.appendChild(host)
  const root = ReactDOMClient.createRoot(host)
  root.render(React.createElement(OpenUIDevtools, { version: '0', enabled: true }))
  unmountCurrent = () => {
    root.unmount()
    host.remove()
  }
  return true
}
