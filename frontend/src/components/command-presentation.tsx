import { useUI } from '@/i18n'
import { ShortcutKeys } from './shortcut-keys'
import { AnimatedGlyph } from './animated-glyph'
import type { CommandID } from '@/lib/commands'
import { commandIcons, commandShortcut, readerFindShortcut, textActions, textShortcut } from '@/lib/command-presentation'
import type { TextAction } from '@/lib/command-presentation'
import { native } from '@/lib/native'

export function CommandPresentation({id,label,articleTargetMatches=true}:{id:CommandID;label?:string;articleTargetMatches?:boolean}) {
 const t=useUI()
 const shortcut=commandShortcut(id,native.isMac(),articleTargetMatches)
 return <><AnimatedGlyph meaning={commandIcons[id]}/><span>{label??t(`cmd_${id}`)}</span>{shortcut&&<ShortcutKeys keys={shortcut.keys} menu />}</>
}
export function ReaderFindPresentation() {
 const t=useUI()
 return <><AnimatedGlyph meaning="search"/><span>{t('menu_find')}</span><ShortcutKeys keys={readerFindShortcut(native.isMac()).keys} menu /></>
}
export function TextActionPresentation({action}:{action:TextAction}) {
 const t=useUI()
 const item=textActions[action],shortcut=textShortcut(action,native.isMac())
 return <><AnimatedGlyph meaning={item.icon}/><span>{t(`menu_${action}`)}</span><ShortcutKeys keys={shortcut.keys} menu /></>
}
