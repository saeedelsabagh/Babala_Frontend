import React from 'react'
import {IconButton,Tooltip} from '@mui/material'
import {WhatsApp} from '@mui/icons-material'

export function whatsappPhone(value){
 let phone=String(value||'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[\s()+.-]/g,'')
 if(phone.startsWith('00'))phone=phone.slice(2)
 if(/^01[0125]\d{8}$/.test(phone))phone='2'+phone
 return /^[1-9]\d{7,14}$/.test(phone)?phone:null
}
export function OrderWhatsApp({order}){
 const phone=whatsappPhone(order.phone)
 const message=`أهلاً ${order.customerName||'بحضرتك'}، أوردر رقم #${order.orderNumber||order.id} خرج من المتجر وهو في الطريق إليك.`
 return <span onClick={event=>event.stopPropagation()}><Tooltip title={phone?'الأوردر خرج من المتجر — إرسال واتساب':'رقم العميل غير مسجل أو غير صالح لواتساب'}><span><IconButton component={phone?'a':'button'} href={phone?'https://wa.me/'+phone+'?text='+encodeURIComponent(message):undefined} target={phone?'_blank':undefined} rel={phone?'noopener noreferrer':undefined} size="small" aria-label={'واتساب للطلب '+order.id} disabled={!phone} sx={{color:'#128c4a'}}><WhatsApp/></IconButton></span></Tooltip></span>
}
