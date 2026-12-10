import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(__dirname, '..')
const outputPath = path.resolve(frontendDir, '../internal/chat/openui_prompt.txt')

const server = await createServer({
  root: frontendDir,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'silent',
})

try {
  const mod = await server.ssrLoadModule('/src/features/chat/openui/library.ts')
  const prompt = mod.openuiLibrary.prompt(mod.openuiPromptOptions)
  await fs.writeFile(outputPath, `${prompt.trim()}\n`, 'utf8')
  const lines = prompt.split('\n').length
  console.log(`Generated ${outputPath} (${prompt.length} chars, ${lines} lines)`)
} finally {
  await server.close()
}
