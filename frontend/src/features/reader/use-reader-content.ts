import { useUI } from '@/i18n'
import { useEffect,useRef,useState } from 'react'
import { useQuery,useQueryClient } from '@tanstack/react-query'
import type { Detail } from '@/lib/reader-api'
import { readerAPI } from '@/lib/reader-api'
import type { Article } from '@/lib/library'
import type { Preferences } from '@/lib/preferences'
export function useReaderContent(article:Article|undefined,preferences:Preferences){
 const uiText = useUI()
 const [mode,setMode]=useState<'feed'|'reader'>('feed'),[extracting,setExtracting]=useState(false),[error,setError]=useState<'' | 'runtime_updated' | 'runtime_extract' | 'runtime_reextract' | 'runtime_cancel'>('')
 const controller=useRef<AbortController|null>(null),generation=useRef(0)
 const client=useQueryClient(),id=article?.id,revision=article?.revision ?? 0
 const key=['reader','content',id,revision,mode,preferences.remote_images]
 const query=useQuery({queryKey:key,queryFn:({signal})=>readerAPI.get(id!,mode,signal),enabled:Boolean(id)&&!article?.contentText,staleTime:60000,retry:false})
 useEffect(()=>()=>{generation.current++;controller.current?.abort()},[id,revision])
 useEffect(()=>{
  if(mode==='reader' && query.error && 'code' in query.error && query.error.code==='NotFound'){setMode('feed');setError('runtime_updated')}
 },[mode,query.error])
 async function extract(){
  if(!id||controller.current)return
  const request=new AbortController(),version=++generation.current
  controller.current=request;setExtracting(true);setError('')
  try{
   const detail=await readerAPI.extract(id,request.signal)
   if(request.signal.aborted||generation.current!==version)return
   client.setQueryData(['reader','content',id,revision,'reader',preferences.remote_images],detail)
   client.setQueryData<Detail>(['reader','content',id,revision,'feed',preferences.remote_images],previous=>previous?{...previous,has_cached:true}:previous)
   setMode('reader')
  }catch{if(generation.current===version)setError(mode === 'reader' ? 'runtime_reextract' : 'runtime_extract')}
  finally{if(generation.current===version){controller.current=null;setExtracting(false)}}
 }
 function cancel(){controller.current?.abort();generation.current++;controller.current=null;setExtracting(false);setError('runtime_cancel')}
 function enter(){
  if(query.data?.has_cached){setError('');setMode('reader')}
  else void extract()
 }
 function leave(){
  controller.current?.abort()
  generation.current++
  controller.current=null
  setExtracting(false)
  setError('')
  setMode('feed')
 }
 return {query,mode,extracting,error:error ? uiText(error) : '',extract,cancel,enter,leave,text:article?.contentText||query.data?.text||'',html:article?.contentText?'':query.data?.html||''}
}
