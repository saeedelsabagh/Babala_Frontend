import {ShippingFeeEditor} from './ShippingFeeEditor'
import {money} from '../utils/format'
import React,{useState} from 'react'
import {Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,FormControlLabel,Paper,Radio,RadioGroup,TextField,Typography} from '@mui/material'
import {api} from '../api/client'
import {mapMerchant} from '../api/mappers'
import {useApiPage,useDebounced} from '../hooks/useApiPage'
import {PageState,ServerPagination} from './ServerPagination'
export function DeliveryOfficeDialog({order:initialOrder,onClose,onSent,onUpdated}){
 const [order,setOrder]=useState(initialOrder),[feeBusy,setFeeBusy]=useState(false),[feeDirty,setFeeDirty]=useState(false)
 const [search,setSearch]=useState(''),[selected,setSelected]=useState(null),[destination,setDestination]=useState(order.deliveryAddress||order.address||''),[notes,setNotes]=useState(order.deliveryRequest?.notes||''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[revision,setRevision]=useState(0)
 const forwarding=Boolean(order.deliveryRequest)
 const query=useDebounced(search)
 const offices=useApiPage('/merchant/delivery-offices',{query},mapMerchant)
 const requests=useApiPage(forwarding?null:'/merchant/orders/'+order.id+'/delivery-requests',{},undefined,revision)
 const active=requests.data.content.find(request=>['PENDING','ACCEPTED'].includes(request.status))
 const finished=['DELIVERED','COMPLETED','CANCELLED'].includes(order.status)
 const send=async e=>{e.preventDefault();if(busy||feeBusy||active||finished)return;if(feeDirty)return setError('احفظ رسوم الشحن قبل إرسال الطلب');if(!selected||!destination.trim())return setError('اختار مكتب الديلفري واكتب عنوان التوصيل');setBusy(true);setError('');try{await api(forwarding?'/merchant/delivery-requests/'+order.deliveryRequest.id+'/forward':'/merchant/orders/'+order.id+'/delivery-requests',{method:'POST',body:{deliveryMerchantId:Number(selected.id),destination:destination.trim(),notes:forwarding?notes.trim():notes.trim()||null,...(forwarding?{version:order.deliveryRequest.version}:{})}});onSent(selected.name)}catch(e){setError(e.message);setRevision(n=>n+1)}finally{setBusy(false)}}
 const cancel=async()=>{if(busy||!active)return;setBusy(true);setError('');try{await api('/merchant/delivery-requests/'+active.id+'/status',{method:'PATCH',body:{status:'CANCELLED',version:active.version}});setRevision(n=>n+1);onUpdated()}catch(e){setError(e.message);setRevision(n=>n+1)}finally{setBusy(false)}}
 return <Dialog open onClose={()=>{if(!busy&&!feeBusy)onClose()}} fullWidth maxWidth="md"><Box component="form" onSubmit={send}><DialogTitle>اختيار مكتب ديلفري — أوردر #{order.orderNumber||order.id}</DialogTitle>
  <DialogContent sx={{display:'flex',flexDirection:'column',gap:2}}>
   {error&&<Alert severity="error">{error}</Alert>}{forwarding&&<Alert severity="info">سيُنقل الطلب إلى المكتب المختار بنفس إجمالي التحصيل وعنوان الاستلام الأصلي. يظل المتجر الأصلي قادراً على متابعته.</Alert>}{finished&&<Alert severity="info">هذا الأوردر انتهى ولا يمكن إرسال طلب توصيل جديد له.</Alert>}
   <PageState source={requests}/>{active&&<Alert severity="info" action={<Button disabled={busy||feeBusy} onClick={cancel}>إلغاء طلب الديلفري</Button>}>يوجد طلب لدى {active.deliveryName} — {active.status==='PENDING'?'بانتظار الموافقة':'تم قبول الطلب'}</Alert>}
   <Typography>العميل: {order.customerName} · {order.phone}</Typography>
   <Typography fontWeight={900}>إجمالي التحصيل من العميل: {money(order.totalAmount)}</Typography>{!forwarding&&<ShippingFeeEditor onDirtyChange={setFeeDirty} onBusyChange={setFeeBusy} order={order} disabled={Boolean(active)||finished||busy||requests.loading||Boolean(requests.error)} onSaved={updated=>{setOrder(updated);onUpdated()}}/>}
   <TextField label="عنوان التوصيل" required fullWidth multiline minRows={2} value={destination} disabled={Boolean(active)||finished||busy} onChange={e=>setDestination(e.target.value)} inputProps={{maxLength:500}}/>
   <TextField label="ملاحظات لمكتب الديلفري" fullWidth multiline value={notes} disabled={Boolean(active)||finished||busy} onChange={e=>setNotes(e.target.value)} inputProps={{maxLength:1000}}/>
   <TextField label="البحث باسم مكتب الديلفري أو الكود" value={search} onChange={e=>setSearch(e.target.value)} inputProps={{maxLength:100}}/>
   <PageState source={offices}/><RadioGroup value={selected?.id||''} aria-label="مكتب الديلفري" onChange={e=>setSelected(offices.data.content.find(office=>office.id===e.target.value))}>
    {offices.data.content.map(office=><Paper variant="outlined" key={office.id} sx={{p:2,mb:1,borderColor:selected?.id===office.id?'primary.main':undefined}}><FormControlLabel disabled={Boolean(active)||finished||busy} value={office.id} control={<Radio/>} label={<Box><Typography fontWeight={800}>{office.name}</Typography><Typography variant="caption" color="text.secondary" sx={{overflowWrap:'anywhere'}}>{office.code}</Typography><Typography variant="body2">{office.phone||'لا يوجد رقم مسجل'}</Typography><Typography color="text.secondary" variant="body2">{office.governorate} · {office.city}</Typography></Box>}/></Paper>)}
   </RadioGroup>
   {!offices.loading&&!offices.error&&!offices.data.content.length&&<Alert severity="info">لا توجد مكاتب ديلفري مطابقة. المكتب يظهر هنا بعد تفعيل «استقبال طلبات الديلفري من المتاجر» في إعدادات حسابه.</Alert>}
   <ServerPagination source={offices} label="مكاتب الديلفري"/>{selected&&<Chip sx={{alignSelf:'flex-start'}} label={'المكتب المختار: '+selected.name}/>}
   <Typography color="text.secondary" variant="body2">سيصل للمكتب المختار عنوان متجرك للاستلام، وعنوان التوصيل واسم العميل ورقم تواصله.</Typography>
  </DialogContent><DialogActions sx={{flexWrap:'wrap',gap:1}}><Button disabled={busy||feeBusy} onClick={onClose}>إغلاق مكاتب الديلفري</Button><Button type="submit" variant="contained" disabled={busy||feeBusy||feeDirty||Boolean(active)||finished||!selected||requests.loading||Boolean(requests.error)}>{busy?'جار التنفيذ…':forwarding?'تحويل إلى مكتب الديلفري':'إرسال طلب الديلفري'}</Button></DialogActions>
 </Box></Dialog>
}
