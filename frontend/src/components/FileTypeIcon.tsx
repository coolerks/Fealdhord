import { useState } from 'react'
import { File, Folder, FolderOpen } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  materialFileExtensions,
  materialFileNames,
  materialFolderNames,
} from './material-file-icons-map'

function extractBaseName(input: string): string {
  const clean = input.replace(/[?#].*$/, '').replace(/[/\\]+$/, '')
  const parts = clean.split(/[/\\]/)
  return (parts.at(-1) ?? clean).trim()
}

export function resolveMaterialFileIcon(nameOrPath: string): string {
  const base = extractBaseName(nameOrPath).toLowerCase()
  if (!base) return 'document'
  if (base in materialFileNames) {
    return materialFileNames[base]
  }
  // 依次尝试从最长复合后缀到最短单后缀（例如 foo.test.tsx -> test.tsx -> tsx）
  let dot = base.indexOf('.')
  while (dot !== -1 && dot < base.length - 1) {
    const ext = base.slice(dot + 1)
    if (ext in materialFileExtensions) {
      return materialFileExtensions[ext]
    }
    dot = base.indexOf('.', dot + 1)
  }
  return 'document'
}

export function resolveMaterialFolderIcon(nameOrPath: string, open = false): string {
  const fallback = open ? 'folder-open' : 'folder'
  const base = extractBaseName(nameOrPath).toLowerCase()
  if (!base) return fallback
  return materialFolderNames[base] ?? fallback
}

export function FileTypeIcon({
  name,
  isDir = false,
  open = false,
  className,
}: {
  name: string
  isDir?: boolean
  open?: boolean
  className?: string
}) {
  const iconName = isDir ? resolveMaterialFolderIcon(name, open) : resolveMaterialFileIcon(name)
  const [failedIcon, setFailedIcon] = useState<string | null>(null)

  if (!iconName || failedIcon === iconName) {
    if (isDir) {
      return open
        ? <FolderOpen className={cn('size-4 shrink-0 text-muted-foreground', className)} aria-hidden="true" />
        : <Folder className={cn('size-4 shrink-0 text-muted-foreground', className)} aria-hidden="true" />
    }
    return <File className={cn('size-4 shrink-0 text-muted-foreground', className)} aria-hidden="true" />
  }

  return (
    <img
      src={`/material-icons/${iconName}.svg`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailedIcon(iconName)}
      className={cn('size-4 shrink-0 select-none object-contain', isDir && open && 'opacity-90', className)}
    />
  )
}
