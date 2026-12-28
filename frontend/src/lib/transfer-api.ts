import { translateUI } from '@/i18n'
import { webMode } from './access'
import * as Service from '../../bindings/github.com/coolerks/Fealdhord/internal/transfer/api'
import type { PreviewData as WirePreview } from '../../bindings/github.com/coolerks/Fealdhord/internal/transfer/models'
export type PreviewData=Omit<WirePreview,'items'>&{items:NonNullable<WirePreview['items']>}
import { unwrap } from './api'
import type { CancellablePromise } from '@wailsio/runtime'
export type { ImportRequest } from '../../bindings/github.com/coolerks/Fealdhord/internal/transfer/models'
export type { ImportOutline } from '../../bindings/github.com/coolerks/Fealdhord/internal/database/models'
async function cancellable<T>(call:CancellablePromise<T>,signal:AbortSignal):Promise<T>{
 const cancel=()=>call.cancel()
 if(signal.aborted)cancel()
 signal.addEventListener('abort',cancel,{once:true})
 try{return await call}finally{signal.removeEventListener('abort',cancel)}
}
export async function previewUpload(file:File,signal:AbortSignal):Promise<PreviewData>{
 const res=await fetch('/files/preview',{method:'POST',body:file,signal,headers:{'X-Fealdhord':'1'}})
 if(!res.ok)throw new Error(res.status===413?translateUI('runtime_size'):translateUI('runtime_upload'))
 const data=unwrap<WirePreview>(await res.json())
 return {...data,name:file.name,items:data.items??[]}
}
async function downloadOPML(signal:AbortSignal){
 const res=await fetch('/files/export',{method:'POST',signal,headers:{'X-Fealdhord':'1'}})
 if(!res.ok)throw new Error(translateUI('runtime_export'))
 const blob=await res.blob()
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='Fealdhord.opml'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 return {name:link.download,bytes:blob.size}
}
export const transferAPI={
 async choose(kind:'import'|'export'){return unwrap(await (kind==='import'?Service.ChooseImport():Service.ChooseExport()))},
 async preview(token:string,signal:AbortSignal){const data=unwrap(await cancellable(Service.PreviewOPML({dialog_token:token}),signal));return {...data,items:data.items??[]}},
 async import(request:Parameters<typeof Service.ImportOPML>[0],signal:AbortSignal){return unwrap(await cancellable(Service.ImportOPML(request),signal))},
 async export(token:string,signal:AbortSignal){if(webMode)return downloadOPML(signal);return unwrap(await cancellable(Service.ExportOPML({dialog_token:token}),signal))},
 async discard(token='',previewID=''){await Service.Discard({dialog_token:token,preview_id:previewID})},
}
