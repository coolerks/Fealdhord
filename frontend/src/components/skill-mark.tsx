import { useUI } from '@/i18n'
import { CustomIcon, hexColorRegex } from '@/components/custom-icon'
import { cn } from '@/lib/utils'

type SkillAppearance = { icon?: string; color?: string; className?: string }

export function SkillIcon({ icon, color, className }: SkillAppearance) {
  return <span className={cn('inline-flex size-4 shrink-0 items-center justify-center', className)}
    style={{ color: color && hexColorRegex.test(color) ? color : undefined }}>
    <CustomIcon value={icon} fallback="blocks" className={cn('size-4', className)} />
  </span>
}

export function SkillMarks({ skills }: { skills?: (SkillAppearance & { name: string })[] | null }) {
  const uiText = useUI()
  if (!skills?.length) return null
  return <ul className="mb-1 flex flex-wrap gap-1.5" aria-label={uiText('sharedUI_skills')}>
    {skills.map(skill => <li key={skill.name}
      className="inline-flex min-w-0 items-center gap-1 rounded-md border border-border/75 bg-background/60 px-1.5 py-0.5 text-xs">
      <SkillIcon {...skill} />
      <span className="truncate" title={skill.name}>{skill.name}</span>
    </li>)}
  </ul>
}
