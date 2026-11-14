import {useCallback,useEffect,useState} from 'react'
import {api,query} from '../api/client'
const empty={content:[],page:0,size:10,totalElements:0,totalPages:0,last:true}
const identity=value=>value
export function useDebounced(value,delay=300){const [result,setResult]=useState(value);useEffect(()=>{const timer=setTimeout(()=>setResult(value),delay);return()=>clearTimeout(timer)},[value,delay]);return result}
export function useApiPage(path,params={},mapper=identity,revision=0){
 const [page,setPage]=useState(0),[size,setSize]=useState(10),[data,setData]=useState(empty),[loading,setLoading]=useState(false),[error,setError]=useState(''),[refreshId,setRefreshId]=useState(0),[loadedKey,setLoadedKey]=useState(null)
 const paramsKey=JSON.stringify(params)
 const refresh=useCallback(()=>setRefreshId(x=>x+1),[])
 useEffect(()=>{setPage(0)},[path,paramsKey])
 useEffect(()=>{
  if(!path){setData(empty);setError('');setLoading(false);return}
  const controller=new AbortController();setLoading(true);setError('')
  api(path+query({...JSON.parse(paramsKey),page,size}),{signal:controller.signal}).then(result=>{
   if(controller.signal.aborted)return
   const max=Math.max(0,result.totalPages-1)
   if(page>max){setPage(max);return}
   setData({...result,content:result.content.map(mapper)});setLoadedKey(path+paramsKey+page+':'+size)
  }).catch(e=>{if(e.name!=='AbortError'){setError(e.message);setData(empty)}}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
  return()=>controller.abort()
 },[path,paramsKey,page,size,mapper,revision,refreshId])
 useEffect(()=>{
  if(!path)return
  const update=()=>{if(document.visibilityState!=='hidden')refresh()}
  const timer=setInterval(update,15000);window.addEventListener('focus',update)
  return()=>{clearInterval(timer);window.removeEventListener('focus',update)}
 },[path,refresh])
 return {data:loadedKey===path+paramsKey+page+':'+size?data:{...data,content:[]},loading,error,page,size,setPage,setSize,refresh}
}
