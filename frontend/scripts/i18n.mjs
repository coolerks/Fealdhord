import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const mode = process.argv[2]
const dir = 'src/i18n/locales'
const read = code => JSON.parse(readFileSync(`${dir}/${code}.json`, 'utf8'))
const canonical = read('zh-Hans')
const args = text => JSON.stringify([...text.matchAll(/{{\s*([\w.-]+)\s*}}/g)].map(match => match[1]).sort())
const errors = []
const codes = ['en','zh-Hans','zh-Hant','ja','ko','es','fr','de','pt','ru']
for (const code of codes) {
  const entries = read(code)
  for (const key of new Set([...Object.keys(canonical), ...Object.keys(entries)])) {
    const value = entries[key]
    if (!Object.hasOwn(canonical, key) || typeof value !== 'string' || !value.trim() ||
        args(value) !== args(canonical[key]) || /[\u{1F1E6}-\u{1F1FF}]/u.test(value)) {
      errors.push(`${code} / ${key} 缺失、多余、空值、旗帜或参数不符`)
    }
  }
}
if (readdirSync(dir).filter(name => name.endsWith('.json')).length !== codes.length) errors.push('资源文件与语言清单不一致')
console.log(`${codes.length} 种语言，每种应有 ${Object.keys(canonical).length} 个键`)
if (mode !== 'check') {
  const paths = ['src/**/*.tsx', 'src/*.tsx', ':!src/**/*.test.tsx', ':!src/*.test.tsx', ':!src/demo/**', ':!src/components/icons/**']
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...paths], { encoding: 'utf8' })
  const matches = []
  for (const file of files.split('\0').filter(Boolean)) {
    if (!existsSync(file)) continue
    const lines = readFileSync(file, 'utf8').split('\n')
    for (const [index, line] of lines.entries()) {
      if (/^\s*(?:\/\/|\/\*|\*|\{\/\*)/.test(line)) continue
      if (/(?:>\s*|(?:label|title|placeholder|aria-label|alt|description|cancelLabel|confirmLabel)\s*=\s*\{?\s*["']|(?:toastFeedback|notify)\(\s*["'])\p{Script=Han}/u.test(line)) {
        matches.push(file + ':' + (index + 1) + ' ' + line.trim().slice(0, 120))
      }
    }
  }
  console.log(`直接中文 JSX 文案候选行数 ${matches.length}`)
  if (mode === 'lint') errors.push(...matches)
  else if (matches.length) console.log(matches.join('\n'))
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
}
