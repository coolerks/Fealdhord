// 兼容 GitHub owner/repo 与 .well-known/skills 独立域名来源。
const GITHUB_SOURCE_RE = /^[^/\s?#]+\/[^/\s?#]+$/
const DOMAIN_SOURCE_RE = /^(?=.{4,253}$)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/
const DISALLOWED_DOMAIN_SUFFIX_RE = /\.(?:localhost|local|internal|home\.arpa|lan)$/i
const NUMERIC_TLD_RE = /\.\d+$/

export function canInstallMarketSkill(source: string, installable?: boolean) {
  if (installable === false) return false
  const trimmed = source.trim()
  if (GITHUB_SOURCE_RE.test(trimmed)) return true
  return (
    DOMAIN_SOURCE_RE.test(trimmed) &&
    !DISALLOWED_DOMAIN_SUFFIX_RE.test(trimmed) &&
    !NUMERIC_TLD_RE.test(trimmed)
  )
}
