import React,{useState} from 'react'
import {createPortal,flushSync} from 'react-dom'
import {Alert,Box,Button,Typography} from '@mui/material'
import {PrintRounded,ContentCopyRounded} from '@mui/icons-material'
import {QRCodeSVG} from 'qrcode.react'

export function StoreQrCode({merchant}){
 const [printing,setPrinting]=useState(false),[notice,setNotice]=useState('')
 if(!merchant.code)return null
 const url=new URL(import.meta.env.VITE_PUBLIC_SITE_URL||window.location.origin)
 url.search='';url.hash='';url.searchParams.set('store',merchant.code)
 const link=url.href
 const card=<Box dir="rtl" sx={{textAlign:'center',p:3,color:'#111',bgcolor:'#fff'}}><Typography fontWeight={900} fontSize={26}>{merchant.name}</Typography><Typography sx={{mb:2}}>امسح الكود لزيارة المتجر</Typography><QRCodeSVG value={link} size={240} level="M" marginSize={4} title={'زيارة متجر '+merchant.name}/><Typography dir="ltr" sx={{mt:1}}>{merchant.code}</Typography><Typography dir="ltr" sx={{overflowWrap:'anywhere',mt:1,fontSize:12}}>{link}</Typography><Typography sx={{mt:2}}>babala</Typography></Box>
 const print=async()=>{flushSync(()=>setPrinting(true));try{await document.fonts.ready;window.print()}finally{setPrinting(false)}}
 return <Box sx={{my:3}}><Typography fontWeight={900}>QR الخاص بمتجرك</Typography><Typography color="text.secondary">يفتح صفحة المتجر والمنتجات مباشرة، دون تسجيل دخول للتصفح.</Typography>{card}<Box sx={{display:'flex',gap:1,flexWrap:'wrap'}}><Button type="button" variant="outlined" startIcon={<PrintRounded/>} onClick={print}>طباعة QR المتجر</Button><Button type="button" startIcon={<ContentCopyRounded/>} onClick={async()=>{try{await navigator.clipboard.writeText(link);setNotice('تم نسخ رابط المتجر')}catch{setNotice('يمكنك تحديد الرابط ونسخه يدوياً')}}}>نسخ رابط المتجر</Button></Box>{['localhost','127.0.0.1'].includes(url.hostname)&&<Alert severity="info" sx={{mt:2}}>الرابط الحالي محلي. للطباعة واستخدامه من موبايلات العملاء، افتح الموقع بعنوانه المنشور أو اضبط VITE_PUBLIC_SITE_URL بعنوان الموقع.</Alert>}{notice&&<Alert severity="info" sx={{mt:1}}>{notice}</Alert>}{printing&&createPortal(<Box className="order-print-root">{card}</Box>,document.body)}</Box>
}
