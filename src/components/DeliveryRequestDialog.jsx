import React,{useState} from 'react'
import {Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,Typography} from '@mui/material'
import {money} from '../utils/format'
const labels={PENDING:'طلب جديد',ACCEPTED:'قيد التوصيل',REJECTED:'مرفوض',COMPLETED:'تم التوصيل',CANCELLED:'ملغي'}
export function DeliveryRequestDialog({request,onClose,onStatus}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const change=async status=>{setBusy(true);setError('');try{await onStatus(request,status);onClose()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <Dialog open fullWidth maxWidth="sm" onClose={()=>{if(!busy)onClose()}}><DialogTitle>تفاصيل الأوردر #{request.orderNumber}</DialogTitle><DialogContent>
 {error&&<Alert severity="error">{error}</Alert>}<Chip size="small" label={labels[request.status]} sx={{mb:2}}/>
 <Alert severity="info" sx={{mb:2}}><Typography fontWeight={900}>المبلغ المطلوب تحصيله من العميل: {money(request.collectionAmount)}</Typography></Alert>
 {request.forwardedByName&&<Alert severity="info" sx={{mb:2}}>محول من مكتب ديلفري: {request.forwardedByName}</Alert>}<Box sx={{display:'grid',gap:1,overflowWrap:'anywhere'}}><Typography>المتجر: {request.senderName} · {request.senderPhone}</Typography><Typography>الاستلام من: {request.pickupAddress}</Typography><Typography>العميل: {request.customerName} · {request.customerPhone}</Typography><Typography sx={{whiteSpace:'pre-wrap'}}>التوصيل إلى: {request.destination}</Typography>{request.notes&&<Typography>ملاحظات: {request.notes}</Typography>}</Box>
 </DialogContent><DialogActions sx={{flexWrap:'wrap',gap:1}}>{request.status==='PENDING'&&<><Button variant="contained" disabled={busy} onClick={()=>change('ACCEPTED')}>قبول طلب الديلفري</Button><Button color="error" disabled={busy} onClick={()=>change('REJECTED')}>رفض الطلب</Button></>}{request.status==='ACCEPTED'&&<Button variant="contained" disabled={busy} onClick={()=>change('COMPLETED')}>تأكيد إتمام التوصيل</Button>}<Button disabled={busy} onClick={onClose}>إغلاق</Button></DialogActions></Dialog>
}
