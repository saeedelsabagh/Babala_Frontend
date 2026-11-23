import React,{useEffect,useState} from 'react'
import {Alert,Box,Button,TextField} from '@mui/material'
import {api} from '../api/client'
import {mapOrder} from '../api/mappers'
export function ShippingFeeEditor({order,onSaved,disabled=false,onBusyChange,onDirtyChange}){
 const [fee,setFee]=useState(String(order.shippingFee??'')),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>{setFee(String(order.shippingFee??''));setError('')},[order.id,order.version,order.shippingFee])
 useEffect(()=>{onDirtyChange?.(Number(fee||0)!==Number(order.shippingFee||0))},[fee,order.shippingFee,onDirtyChange])
 if(order.fulfillmentType!=='SHIPPING'||!['NEW','CONFIRMED','PREPARING'].includes(order.status))return null
 const save=async()=>{
  const amount=fee.trim()===''?0:Number(fee)
  if(!Number.isFinite(amount)||amount<0||amount>9999999999.99||Math.abs(amount*100-Math.round(amount*100))>.00001){setError('اكتب رسوماً صحيحة، بحد أقصى منزلتين عشريتين');return}
  setBusy(true);onBusyChange?.(true);setError('')
  try{await onSaved(mapOrder(await api('/merchant/orders/'+order.id+'/shipping-fee',{method:'PATCH',body:{shippingFee:amount,version:order.version}})))}catch(e){setError(e.message)}finally{setBusy(false);onBusyChange?.(false)}
 }
 return <Box sx={{my:2}}><Box sx={{display:'flex',alignItems:'flex-start',gap:1,flexWrap:'wrap'}}><TextField onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(!busy&&!disabled)save()}}} type="number" size="small" label="رسوم شحن هذا الأوردر (اختياري)" value={fee} onChange={e=>setFee(e.target.value)} disabled={busy||disabled} helperText="اتركها فارغة أو اكتب 0 للشحن المجاني. اضغط حفظ رسوم الشحن قبل إرسال طلب الديلفري." inputProps={{min:0,max:9999999999.99,step:.01}} sx={{minWidth:240,flex:1}}/><Button disabled={busy||disabled} onClick={save}>حفظ رسوم الشحن</Button></Box>{error&&<Alert severity="error">{error}</Alert>}</Box>
}
