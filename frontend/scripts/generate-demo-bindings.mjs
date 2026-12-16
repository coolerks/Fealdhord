import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(frontendRoot, '..')
const bindingsRoot = path.join(frontendRoot, 'bindings', 'github.com', 'coolerks', 'Fealdhord', 'internal')
const outDir = path.join(frontendRoot, 'src', 'demo')

fs.mkdirSync(outDir, { recursive: true })

// 1. 扫描 Wails bindings 生成 Call.ByID -> "pkg/file.Method" 映射
const idMap = {}

function walk(dir) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full)
    } else if (entry.name.endsWith('.ts') && entry.name !== 'models.ts' && entry.name !== 'index.ts') {
      const rel = path.relative(bindingsRoot, full).replace(/\\/g, '/').replace(/\.ts$/, '')
      const content = fs.readFileSync(full, 'utf8')
      const fnRegex = /export function (\w+)\([^)]*\)[^{]*\{[\s\S]*?\$Call\.ByID\((\d+)/g
      let m
      while ((m = fnRegex.exec(content)) !== null) {
        const [, method, idStr] = m
        idMap[Number(idStr)] = `${rel}.${method}`
      }
    }
  }
}

walk(bindingsRoot)

const bindingCode = `// 自动生成，请勿手动编辑（由 scripts/generate-demo-bindings.mjs 生成）
export const BINDING_ID_MAP: Record<number, string> = ${JSON.stringify(idMap, null, 2)}
`
fs.writeFileSync(path.join(outDir, 'binding-map.generated.ts'), bindingCode, 'utf8')
console.log(`[generate-demo-bindings] 已提取 ${Object.keys(idMap).length} 个 Wails 绑定方法映射`)

// 2. 同步全部 18 套真实内置主题（含 light.css / dark.css / manifest / readme）
const builtinsDir = path.join(repoRoot, 'internal', 'theme', 'builtins')
const order = [
  'sujian',
  'neumorphism',
  'claymorphism',
  'brutalist',
  'sketch',
  'tactile',
  'swiss',
  'eink',
  'editorial',
  'porcelain',
  'paper-craft',
  'fresh-breeze',
  'bauhaus',
  'retro-os',
  'millennium-blue',
  'aero-glass',
  'terminal',
]

const defaultTheme = {
  id: 'default',
  name: '默认',
  description: '折栈原生极简界面与三端系统材质，克制通透。',
  author: '折栈',
  version: '2.0.0',
  source: 'builtin',
  category: 'default',
  modes: ['light', 'dark'],
  preview: {
    light: {
      background: '#ffffff',
      sidebar: '#ededef',
      foreground: '#202020',
      primary: '#292929',
      titlebar: '#f5f5f7',
      card: '#ffffff',
      border: '#e5e5e7',
      radius: '8px',
      borderWidth: '1px',
      style: 'default',
    },
    dark: {
      background: '#202022',
      sidebar: '#232327',
      foreground: '#f1f1f2',
      primary: '#ededf0',
      titlebar: '#232327',
      card: '#2a2a2d',
      border: '#39393d',
      radius: '8px',
      borderWidth: '1px',
      style: 'default',
    },
  },
  lightCss: '',
  darkCss: '',
  readme: '# 默认主题\n\n折栈原生界面风格，保留 macOS 毛玻璃、Windows 亚克力与 Linux 原生实色窗口材质，中性柔和、耐看克制。',
  revision: 'default',
}

const themes = [defaultTheme]
if (fs.existsSync(builtinsDir)) {
  for (const id of order) {
    const dir = path.join(builtinsDir, id)
    const manifestPath = path.join(dir, 'manifest.json')
    if (!fs.existsSync(manifestPath)) continue
    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    const lightCss = fs.existsSync(path.join(dir, 'light.css'))
      ? fs.readFileSync(path.join(dir, 'light.css'), 'utf8').trim()
      : ''
    const darkCss = fs.existsSync(path.join(dir, 'dark.css'))
      ? fs.readFileSync(path.join(dir, 'dark.css'), 'utf8').trim()
      : ''
    const readme = fs.existsSync(path.join(dir, 'README.md'))
      ? fs.readFileSync(path.join(dir, 'README.md'), 'utf8').trim()
      : ''
    themes.push({
      id: `builtin:${raw.id || id}`,
      name: raw.name || id,
      description: raw.description || '',
      author: raw.author || '折栈',
      version: raw.version || '2.0.0',
      source: 'builtin',
      category: raw.category || 'style',
      modes: raw.modes || ['light', 'dark'],
      preview: raw.preview,
      codeTheme: raw.codeTheme,
      lightCss,
      darkCss,
      readme,
      revision: `demo-${id}`,
    })
  }
}

const themesCode = `// 自动生成，请勿手动编辑（由 scripts/generate-demo-bindings.mjs 生成）
export interface DemoBuiltinTheme {
  id: string
  name: string
  description: string
  author: string
  version: string
  source: string
  category: string
  modes: string[]
  preview: Record<string, Record<string, string>>
  codeTheme?: { light?: string; dark?: string }
  lightCss: string
  darkCss: string
  readme: string
  revision: string
}

export const DEMO_BUILTIN_THEMES: DemoBuiltinTheme[] = ${JSON.stringify(themes, null, 2)}
`
fs.writeFileSync(path.join(outDir, 'builtin-themes.generated.ts'), themesCode, 'utf8')
console.log(`[generate-demo-bindings] 已打包 ${themes.length} 套真实内置主题完整 CSS`)
