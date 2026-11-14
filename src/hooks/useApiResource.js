import {useCallback,useEffect,useState} from 'react'
import {api} from '../api/client'
export function useApiResource(path,revision=0,poll=false){
 const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(false),[refreshId,setRefreshId]=useState(0),[loadedPath,setLoadedPath]=useState(null)
 const refresh=useCallback(()=>setRefreshId(x=>x+1),[])
 useEffect(()=>{if(!path){setData(null);return}const controller=new AbortController();setLoading(true);setError('');api(path,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted){setData(value);setLoadedPath(path)}}).catch(e=>{if(e.name!=='AbortError')setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[path,revision,refreshId])
 useEffect(()=>{if(!path||!poll)return;const update=()=>{if(document.visibilityState!=='hidden')refresh()};const timer=setInterval(update,15000);window.addEventListener('focus',update);return()=>{clearInterval(timer);window.removeEventListener('focus',update)}},[path,poll,refresh])
 return {data:loadedPath===path?data:null,error,loading,refresh}
}
