import React,{useState} from 'react'
import {createPortal,flushSync} from 'react-dom'
import {Alert,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,Typography} from '@mui/material'
import {PrintRounded,DoneAllRounded} from '@mui/icons-material'
import {api,query as queryString} from '../api/client'
import {mapInbox,mapOrder} from '../api/mappers'
import {OrderPrint} from './OrderPrint'

// Collect the current result set before changing any status, so pagination cannot skip orders.
async function snapshot(query){
 const entries=new Map()
 for(let page=0;;page++){
  const result=await api('/merchant/orders/inbox'+queryString({query,page,size:100}))
  for(const entry of result.content){const order=mapInbox(entry);entries.set(order.id,order)}
  if(result.last||page+1>=result.totalPages)break
 }
 return [...entries.values()]
}
export function OrderBatchActions({query='',deliveryOffice=false,onChanged,disabled=false}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[pending,setPending]=useState(null),[receipts,setReceipts]=useState([])
 const eligible=order=>!order.deliveryRequest&&!(deliveryOffice&&order.fulfillmentType==='PICKUP')&&['NEW','CONFIRMED','PREPARING'].includes(order.status)
 const begin=async action=>{
  setBusy(true);setNotice(null)
  try{
   const entries=await snapshot(query)
   if(!entries.length){setNotice({severity:'info',text:'لا توجد أوردرات'});return}
   if(action==='prepare'){setPending({orders:entries.filter(eligible),skipped:entries.filter(order=>!eligible(order)).length});return}
   const printed=[]
   for(const entry of entries){
    if(entry.deliveryRequest){const d=entry.deliveryRequest;printed.push({...entry,address:d.destination,customerNotes:d.notes})}
    else printed.push(mapOrder(await api('/orders/'+entry.id)))
   }
   flushSync(()=>setReceipts(printed))
   try{await document.fonts.ready;window.print()}finally{setReceipts([])}
  }catch(error){setNotice({severity:'error',text:error.message})}finally{setBusy(false)}
 }
 const prepare=async()=>{
  setBusy(true);let updated=0,failed=0
  try{
   for(const order of pending.orders){
    try{await api('/merchant/orders/'+order.id+'/status',{method:'PATCH',body:{status:order.fulfillmentType==='SHIPPING'?'SHIPPED':'READY_FOR_PICKUP',version:order.version}});updated++}catch{failed++}
   }
   setNotice({severity:failed?'warning':'success',text:`تم تجهيز ${updated} أوردر${failed?`، وتعذر تحديث ${failed} أوردر. راجع الحالات الحالية وحاول مرة أخرى`:''}`})
  }finally{setPending(null);setBusy(false);onChanged()}
 }
 return <>
  <Box sx={{display:'flex',gap:1,flexWrap:'wrap',mb:2}}>
   <Button variant="outlined" startIcon={<PrintRounded/>} disabled={busy||disabled} onClick={()=>begin('print')}>{busy?'جار التنفيذ…':'طباعة كل الأوردرات'}</Button>
   <Button variant="contained" startIcon={<DoneAllRounded/>} disabled={busy||disabled} onClick={()=>begin('prepare')}>جعل كل الأوردرات مجهزة</Button>
  </Box>
  {notice&&<Alert severity={notice.severity} sx={{mb:2}}>{notice.text}</Alert>}
  <Dialog open={Boolean(pending)} onClose={()=>{if(!busy)setPending(null)}} fullWidth maxWidth="sm">
   <DialogTitle>جعل كل الأوردرات مجهزة</DialogTitle><DialogContent>
    <Typography>سيتم تحديث {pending?.orders.length||0} أوردر إلى «جاهز للاستلام» للاستلام من المكان، أو «تم الشحن» للشحن و«جاهز للتقديم» لداخل المطعم، عبر كل صفحات النتائج{query?' المطابقة للبحث الحالي':''}.</Typography>
    <Typography sx={{mt:1}}>تأكيد التسليم يظل خطوة منفصلة.</Typography>
    {Boolean(pending?.skipped)&&<Alert severity="info" sx={{mt:2}}>تم استبعاد {pending.skipped} طلب: تشمل الطلبات المجهزة بالفعل، وطلبات الديلفري التي لها قبول وتأكيد تسليم منفصلان.</Alert>}
   </DialogContent><DialogActions><Button disabled={busy} onClick={()=>setPending(null)}>رجوع</Button><Button variant="contained" disabled={busy||!pending?.orders.length} onClick={prepare}>{busy?'جار تجهيز الأوردرات…':'تأكيد تجهيز الكل'}</Button></DialogActions>
  </Dialog>
  {receipts.length>0&&createPortal(<Box className="order-print-root">{receipts.map(order=><OrderPrint key={order.id} order={order} embedded/>)}</Box>,document.body)}
 </>
}
