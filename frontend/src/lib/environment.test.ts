import { afterEach, describe, expect, it, vi } from 'vitest'
import { native } from './native'
import {
  revealInFileManagerErrorKey,
  revealInFileManagerKey,
  revealNamedInFileManagerKey,
} from './environment'

describe('file manager reveal i18n keys by platform', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns Finder keys on macOS', () => {
    vi.spyOn(native, 'isMac').mockReturnValue(true)
    vi.spyOn(native, 'isWindows').mockReturnValue(false)
    vi.spyOn(native, 'isLinux').mockReturnValue(false)
    expect(revealInFileManagerKey()).toBe('common_reveal_mac')
    expect(revealInFileManagerErrorKey()).toBe('files_reveal_mac')
    expect(revealNamedInFileManagerKey()).toBe('inlineChat_show_mac')
  })

  it('returns File Explorer keys on Windows', () => {
    vi.spyOn(native, 'isMac').mockReturnValue(false)
    vi.spyOn(native, 'isWindows').mockReturnValue(true)
    vi.spyOn(native, 'isLinux').mockReturnValue(false)
    expect(revealInFileManagerKey()).toBe('common_reveal_windows')
    expect(revealInFileManagerErrorKey()).toBe('files_reveal_windows')
    expect(revealNamedInFileManagerKey()).toBe('inlineChat_show_windows')
  })

  it('falls back to generic file manager keys on Linux/other', () => {
    vi.spyOn(native, 'isMac').mockReturnValue(false)
    vi.spyOn(native, 'isWindows').mockReturnValue(false)
    vi.spyOn(native, 'isLinux').mockReturnValue(true)
    expect(revealInFileManagerKey()).toBe('common_reveal')
    expect(revealInFileManagerErrorKey()).toBe('files_reveal')
    expect(revealNamedInFileManagerKey()).toBe('inlineChat_show')
  })
})
