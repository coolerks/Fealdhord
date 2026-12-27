import { translateUI } from '@/i18n'
import { webMode } from './access'
import { CopyInlineImage } from '../../bindings/github.com/coolerks/Fealdhord/internal/media/api'
import { notify } from './notifications'

const inlinePath = /^\/media\/inline\/([a-f0-9]{64})$/

export function readerImageID(image: HTMLImageElement) {
  return inlinePath.exec(image.getAttribute('src') ?? '')?.[1]
}

export async function copyReaderImage(id: string) {
  try {
    if (webMode) {
      if (!navigator.clipboard?.write || !/^[a-f0-9]{64}$/.test(id)) throw new Error(translateUI('feedback_noCopy'))
      const res = await fetch('/media/inline/' + id)
      if (!res.ok) throw new Error(translateUI('feedback_load'))
      const blob = await res.blob()
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
      await notify(translateUI('feedback_copied'))
      return
    }
    const result = await CopyInlineImage(id)
    if (!result.ok) throw new Error(result.error?.message || translateUI('feedback_copy'))
    await notify(translateUI('feedback_copied'))
  } catch (error) {
    await notify(error instanceof Error ? error.message : translateUI('feedback_copy'), undefined, true)
  }
}
