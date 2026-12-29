// 旧版 OpenUI 卡片没有 installable，仍需验证来源能否交给 skills.sh 下载。
export function canInstallMarketSkill(source: string, installable?: boolean) {
  return installable !== false && /^[^/\s?#]+\/[^/\s?#]+$/.test(source)
}
