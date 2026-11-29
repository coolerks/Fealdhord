import { describe, expect, it } from 'vitest'
import { resolveMaterialFileIcon, resolveMaterialFolderIcon } from './FileTypeIcon'

describe('FileTypeIcon resolver', () => {
  it('matches exact filenames before extensions', () => {
    expect(resolveMaterialFileIcon('package.json')).toBe('nodejs')
    expect(resolveMaterialFileIcon('/path/to/Dockerfile')).toBe('docker')
  })

  it('matches compound and single file extensions', () => {
    expect(resolveMaterialFileIcon('types.d.ts')).toBe('typescript-def')
    expect(resolveMaterialFileIcon('internal/chat/groups.go')).toBe('go')
    expect(resolveMaterialFileIcon('README.md')).toBe('readme')
    expect(resolveMaterialFileIcon('notes.md')).toBe('markdown')
    expect(resolveMaterialFileIcon('script.py')).toBe('python')
  })

  it('falls back to document for unknown extensions', () => {
    expect(resolveMaterialFileIcon('unknown.fealdhord_ext_xyz')).toBe('document')
  })

  it('matches known folder names and falls back to folder-base for generic folders', () => {
    expect(resolveMaterialFolderIcon('src')).toBe('folder-src')
    expect(resolveMaterialFolderIcon('docs')).toBe('folder-docs')
    expect(resolveMaterialFolderIcon('some-random-folder-xyz')).toBe('folder-base')
    expect(resolveMaterialFolderIcon('阅读归档')).toBe('folder-base')
  })
})
