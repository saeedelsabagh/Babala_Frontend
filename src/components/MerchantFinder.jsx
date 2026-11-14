import React,{useEffect,useState} from 'react'
import {Alert,Button,Box,InputAdornment,Paper,TextField,Typography} from '@mui/material'
import {SearchRounded} from '@mui/icons-material'
import {api} from '../api/client'
import {mapMerchant} from '../api/mappers'
import {useApiPage,useDebounced} from '../hooks/useApiPage'
import {PageState,ServerPagination} from './ServerPagination'
export function MerchantFinder({merchant,onSelect}){
 const [search,setSearch]=useState(''),[codeResult,setCodeResult]=useState(null),[codeError,setCodeError]=useState(''),[codeLoading,setCodeLoading]=useState(false)
 const query=useDebounced(search.trim()),byCode=query.toUpperCase().startsWith('BABA-')
 const results=useApiPage(query&&!byCode?'/merchants/search':null,{query},mapMerchant)
 useEffect(()=>{setCodeResult(null);setCodeError('');if(!byCode){setCodeLoading(false);return}const controller=new AbortController();setCodeLoading(true);api('/merchants/code/'+encodeURIComponent(query),{signal:controller.signal}).then(m=>{if(!controller.signal.aborted)setCodeResult(mapMerchant(m))}).catch(e=>{if(e.name!=='AbortError')setCodeError(e.message)}).finally(()=>{if(!controller.signal.aborted)setCodeLoading(false)});return()=>controller.abort()},[byCode,query])
 const companies=byCode?(codeResult?[codeResult]:[]):results.data.content
 return <Paper className="content-panel merchant-finder"><Typography fontWeight={900} mb={1}>متجرك المفضل، في مكان واحد</Typography><Typography variant="body2" color="text.secondary" mb={2}>ابحث بكود الشركة بالكامل أو بداية اسمها</Typography><TextField fullWidth placeholder="اسم التاجر أو كود المتجر..." value={search} onChange={e=>setSearch(e.target.value)} inputProps={{'aria-label':'البحث عن تاجر',maxLength:100}} InputProps={{startAdornment:<InputAdornment position="start"><SearchRounded/></InputAdornment>}}/>{query&&<><PageState source={byCode?{loading:codeLoading,error:codeError}:results}/>{companies.map(m=><Button key={m.id} fullWidth className="merchant-result" onClick={()=>onSelect(m)}>{m.name} — {m.code}</Button>)}{!byCode&&<ServerPagination source={results} label="نتائج الشركات"/>}{!codeLoading&&!results.loading&&!companies.length&&!codeError&&!results.error&&<Typography color="text.secondary" mt={2}>لا يوجد متجر مطابق للبحث</Typography>}</>}{merchant&&<Alert severity="success" sx={{mt:2}}>التاجر المختار: {merchant.name} ({merchant.code})</Alert>}</Paper>
}
