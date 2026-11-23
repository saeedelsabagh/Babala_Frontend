import React,{useState} from 'react'
import {createPortal,flushSync} from 'react-dom'
import {Alert,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,Typography} from '@mui/material'
import {PrintRounded,DoneAllRounded} from '@mui/icons-material'
import {api,query as queryString} from '../api/client'
import {mapInbox,mapOrder} from '../api/mappers'
import {OrderPrint} from './OrderPrint'

// Collect the current result set before changing any status, so pagination cannot skip orders.
async function snapshot(query,unprinted=false){
 const entries=new Map()
 for(let page=0;;page++){
  const result=await api('/merchant/orders/inbox'+queryString({query,page,size:100,unprinted}))
  for(const entry of result.content){const order=mapInbox(entry);entries.set(order.id,order)}
  if(result.last||page+1>=result.totalPages)break
 }
 return [...entries.values()]
}
export function OrderBatchActions({query='',deliveryOffice=false,onChanged,disabled=false}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[pending,setPending]=useState(null),[receipts,setReceipts]=useState([])
 const targetStatus=order=>deliveryOffice&&order.fulfillmentType==='PICKUP'?'COMPLETED':order.fulfillmentType==='SHIPPING'?'SHIPPED':'READY_FOR_PICKUP'
 const eligible=order=>order.deliveryRequest?['PENDING','ACCEPTED'].includes(order.deliveryRequest.status):!['CANCELLED','DELIVERED','COMPLETED'].includes(order.status)&&order.status!==targetStatus(order)
 const begin=async action=>{
  setBusy(true);setNotice(null)
  try{
   const entries=await snapshot(query,action==='print')
   if(!entries.length){setNotice({severity:'info',text:action==='print'?'لا توجد أوردرات جديدة لم تُطبع':'لا توجد أوردرات'});return}
   if(action==='prepare'){setPending({orders:entries.filter(eligible),skipped:entries.filter(order=>!eligible(order)).length});return}
   const batch=[]
   for(const entry of entries){
    const d=entry.deliveryRequest
    const receipt=d?{...entry,address:d.destination,customerNotes:d.notes}:mapOrder(await api('/orders/'+entry.id))
    batch.push(receipt)
   }
   flushSync(()=>setReceipts(batch))
   await document.fonts.ready
   // One browser dialog owns the entire batch. Cancel cannot start another order.
   await new Promise((resolve,reject)=>{
     const closed=()=>{window.removeEventListener('afterprint',closed);resolve()}
     window.addEventListener('afterprint',closed)
     try{window.print()}catch(error){window.removeEventListener('afterprint',closed);reject(error)}
   })
   for(const entry of entries){
    const d=entry.deliveryRequest
    try{await api('/merchant/orders/printed',{method:'POST',body:{kind:d?'DELIVERY':'ORDER',sourceId:d?.id||entry.id}})}
    catch(error){throw new Error('تعذر تسجيل الأوردر '+entry.orderNumber+' كمطبوع؛ تم إيقاف الدفعة. قد يظهر مرة أخرى في غير المطبوعة. '+error.message)}
   }
   setNotice({severity:'info',text:'أُغلقت نافذة الدفعة. المتصفح لا يحدد هل طُبعت أو أُلغيت؛ سُجلت الأوردرات ضمن المطبوعة.'})
  }catch(error){setNotice({severity:'error',text:error.message})}finally{setReceipts([]);setBusy(false)}
 }
 const prepare=async()=>{
  setBusy(true);let updated=0,failed=0
  try{
   for(const order of pending.orders){
    try{
     if(order.deliveryRequest){
      let request=order.deliveryRequest
      if(request.status==='PENDING')request=await api('/merchant/delivery-requests/'+request.id+'/status',{method:'PATCH',body:{status:'ACCEPTED',version:request.version}})
      await api('/merchant/delivery-requests/'+request.id+'/status',{method:'PATCH',body:{status:'COMPLETED',version:request.version}})
     }else await api('/merchant/orders/'+order.id+'/status',{method:'PATCH',body:{status:targetStatus(order),version:order.version}})
     updated++
    }catch{failed++}
   }
   setNotice({severity:failed?'warning':'success',text:`تم تجهيز ${updated} أوردر${failed?`، وتعذر تحديث ${failed} أوردر. راجع الحالات الحالية وحاول مرة أخرى`:''}`})
  }finally{setPending(null);setBusy(false);onChanged()}
 }
 return <>
  <Box sx={{display:'flex',gap:1,flexWrap:'wrap',mb:2}}>
   <Button variant="outlined" startIcon={<PrintRounded/>} disabled={busy||disabled} onClick={()=>begin('print')}>{busy?'جار التنفيذ…':'طباعة كل الأوردرات غير المطبوعة'}</Button>
   <Button variant="contained" startIcon={<DoneAllRounded/>} disabled={busy||disabled} onClick={()=>begin('prepare')}>جعل كل الأوردرات مجهزة</Button>
  </Box>
  <Typography variant="caption" display="block" sx={{mb:1}}>الطباعة من الأقدم للأحدث في نافذة واحدة، وكل أوردر يبدأ في صفحة مستقلة. Cancel يلغي الدفعة كلها. تُسجّل الدفعة بعد إغلاق النافذة حتى لو أُلغيت.</Typography>
  {notice&&<Alert severity={notice.severity} sx={{mb:2}}>{notice.text}</Alert>}
  <Dialog open={Boolean(pending)} onClose={()=>{if(!busy)setPending(null)}} fullWidth maxWidth="sm">
   <DialogTitle>جعل كل الأوردرات مجهزة</DialogTitle><DialogContent>
    <Typography>سيتم تحديث {pending?.orders.length||0} أوردر إلى آخر حالة مناسبة لنوعه، عبر كل صفحات النتائج{query?' المطابقة للبحث الحالي':''}.</Typography>
    <Typography sx={{mt:1}}>طلبات الشحن تصبح «تم الشحن»، وداخل المطعم «جاهز للتقديم»، والاستلام من المتجر العادي «جاهز للاستلام».</Typography>
    {deliveryOffice&&<Alert severity="warning" sx={{mt:2}}>طلبات الاستلام الخاصة بمكتب الديلفري ستصبح «مكتمل». تأكد أنها سُلّمت بالفعل.</Alert>}
    {Boolean(pending?.orders.some(order=>order.deliveryRequest))&&<Alert severity="warning" sx={{mt:2}}>طلبات التوصيل الواردة ستُقبل عند الحاجة ثم يُؤكد توصيلها. تأكد أن التوصيل تم فعلاً قبل التأكيد.</Alert>}
    {!deliveryOffice&&<Typography sx={{mt:1}}>تأكيد التسليم يظل خطوة منفصلة.</Typography>}
    {Boolean(pending?.skipped)&&<Alert severity="info" sx={{mt:2}}>تم استبعاد {pending.skipped} طلب لأنه في الحالة المطلوبة بالفعل أو انتهى.</Alert>}
   </DialogContent><DialogActions><Button disabled={busy} onClick={()=>setPending(null)}>رجوع</Button><Button variant="contained" disabled={busy||!pending?.orders.length} onClick={prepare}>{busy?'جار تجهيز الأوردرات…':'تأكيد تجهيز الكل'}</Button></DialogActions>
  </Dialog>
  {receipts.length>0&&createPortal(<Box className="order-print-root thermal-receipt">{receipts.map(order=><OrderPrint key={order.id} order={order} embedded/>)}</Box>,document.body)}
 </>
}
