import React,{useState} from 'react'
import {IconButton,Menu,MenuItem,Tooltip} from '@mui/material'
import {WhatsApp} from '@mui/icons-material'

export function whatsappPhone(value){
 let phone=String(value||'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[\s()+.-]/g,'')
 if(phone.startsWith('00'))phone=phone.slice(2)
 if(/^01[0125]\d{8}$/.test(phone))phone='2'+phone
 return /^[1-9]\d{7,14}$/.test(phone)?phone:null
}
export function OrderWhatsApp({order}){
 const [anchor,setAnchor]=useState(null),phone=whatsappPhone(order.phone)
 const message=arrived=>`أهلاً ${order.customerName||'بحضرتك'}، أوردر رقم #${order.orderNumber||order.id} ${arrived?'وصل. شكراً لتعاملك معانا.':'خرج من المتجر وهو في الطريق إليك.'}`
 return <span onClick={event=>event.stopPropagation()}><Tooltip title={phone?'إرسال رسالة واتساب للعميل':'رقم العميل غير مسجل أو غير صالح لواتساب'}><span><IconButton size="small" aria-label={'واتساب للطلب '+order.id} disabled={!phone} onClick={event=>setAnchor(event.currentTarget)} sx={{color:'#128c4a'}}><WhatsApp/></IconButton></span></Tooltip><Menu anchorEl={anchor} open={Boolean(anchor)} onClose={()=>setAnchor(null)}>{[false,true].map(arrived=><MenuItem key={String(arrived)} component="a" href={phone?'https://wa.me/'+phone+'?text='+encodeURIComponent(message(arrived)):undefined} target="_blank" rel="noopener noreferrer" onClick={()=>setAnchor(null)}>{arrived?'الأوردر وصل':'الأوردر خرج من المتجر'}</MenuItem>)}</Menu></span>
}
