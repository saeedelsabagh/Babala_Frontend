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
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[pending,setPending]=useState(null),[receipts,setReceipts]=useState([]),[printQueue,setPrintQueue]=useState([]),[awaitingConfirmation,setAwaitingConfirmation]=useState(false)
 const targetStatus=order=>deliveryOffice&&order.fulfillmentType==='PICKUP'?'COMPLETED':order.fulfillmentType==='SHIPPING'?'SHIPPED':'READY_FOR_PICKUP'
 const eligible=order=>order.deliveryRequest?['PENDING','ACCEPTED'].includes(order.deliveryRequest.status):!['CANCELLED','DELIVERED','COMPLETED'].includes(order.status)&&order.status!==targetStatus(order)
 const begin=async action=>{
  setBusy(true);setNotice(null)
  try{
   const entries=await snapshot(query,action==='print')
   if(!entries.length){setNotice({severity:'info',text:action==='print'?'لا توجد أوردرات جديدة لم تُطبع':'لا توجد أوردرات'});return}
   if(action==='prepare'){setPending({orders:entries.filter(eligible),skipped:entries.filter(order=>!eligible(order)).length});return}
   setPrintQueue(entries);setAwaitingConfirmation(false)
  }catch(error){setNotice({severity:'error',text:error.message})}finally{setBusy(false)}
 }
 const printNext=async()=>{
  setBusy(true);setNotice(null)
  try{
   const entry=printQueue[0],d=entry.deliveryRequest
   const receipt=d?{...entry,address:d.destination,customerNotes:d.notes}:mapOrder(await api('/orders/'+entry.id))
   flushSync(()=>setReceipts([receipt]))
   await document.fonts.ready;window.print();setAwaitingConfirmation(true)
  }catch(error){setNotice({severity:'error',text:error.message})}finally{setReceipts([]);setBusy(false)}
 }
 const confirmPrinted=async()=>{
  setBusy(true)
  try{
   const entry=printQueue[0]
   await api('/merchant/orders/printed',{method:'POST',body:{kind:entry.deliveryRequest?'DELIVERY':'ORDER',sourceId:entry.deliveryRequest?.id||entry.id}})
   setPrintQueue(items=>items.slice(1));setAwaitingConfirmation(false)
   if(printQueue.length===1)setNotice({severity:'success',text:'تم تأكيد طباعة الأوردرات، ولن تظهر في الطباعة الجماعية مرة أخرى'})
  }catch(error){setNotice({severity:'error',text:'تعذر حفظ تأكيد الطباعة. أعد محاولة التأكيد فقط، بدون إعادة طباعة. '+error.message})}finally{setBusy(false)}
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
   <Button variant="outlined" startIcon={<PrintRounded/>} disabled={busy||disabled||Boolean(printQueue.length)} onClick={()=>begin('print')}>{busy?'جار التنفيذ…':'طباعة كل الأوردرات غير المطبوعة'}</Button>
   <Button variant="contained" startIcon={<DoneAllRounded/>} disabled={busy||disabled} onClick={()=>begin('prepare')}>جعل كل الأوردرات مجهزة</Button>
  </Box>
  {notice&&<Alert severity={notice.severity} sx={{mb:2}}>{notice.text}</Alert>}
  <Dialog open={Boolean(printQueue.length)} onClose={()=>{if(!busy)setPrintQueue([])}} fullWidth maxWidth="sm">
   <DialogTitle>طباعة حرارية — أوردر مستقل</DialogTitle>
   <DialogContent><Typography>الأوردر: {printQueue[0]?.orderNumber} — المتبقي {printQueue.length}</Typography><Typography sx={{mt:1}}>اختار الطابعة الحرارية ومقاس الورق 58 أو 80 مم في نافذة الطباعة. كل أوردر يُرسل في طلب طباعة مستقل.</Typography>{awaitingConfirmation&&<Alert severity="info" sx={{mt:2}}>هل طُبع الإيصال فعلاً؟ تأكيدك يحفظه كمطبوع. لو ألغيت الطباعة، أعد المحاولة أو أوقف العملية.</Alert>}{notice?.severity==='error'&&<Alert severity="error" sx={{mt:2}}>{notice.text}</Alert>}</DialogContent>
   <DialogActions><Button disabled={busy} onClick={()=>setPrintQueue([])}>إيقاف</Button><Button startIcon={<PrintRounded/>} disabled={busy} onClick={printNext}>{awaitingConfirmation?'إعادة طباعة هذا الأوردر':'طباعة هذا الأوردر'}</Button>{awaitingConfirmation&&<Button variant="contained" disabled={busy} onClick={confirmPrinted}>تمت الطباعة — التالي</Button>}</DialogActions>
  </Dialog>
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
