import React,{useState} from 'react'
import {Alert,Box,Button,Divider,FormControlLabel,IconButton,InputAdornment,Paper,Switch,TextField,Tooltip,Typography} from '@mui/material'
import {ContentCopyRounded} from '@mui/icons-material'
import {StoreQrCode} from './StoreQrCode'
const paymentFields=[['bankName','اسم البنك',150],['accountHolder','اسم صاحب الحساب',150],['bankAccount','رقم الحساب البنكي',100],['iban','رقم IBAN',34],['instapayAddress','حساب إنستا باي',150],['vodafoneCash','رقم فودافون كاش',16],['walletName','اسم محفظة أخرى',100],['walletNumber','رقم المحفظة الأخرى',16]]
export function SettingsPage({merchant,onSave}){
 const [form,setForm]=useState(()=>({name:merchant.name||'',phone:merchant.phone||'',...Object.fromEntries(paymentFields.map(([key])=>[key,merchant[key]||''])),offersDelivery:Boolean(merchant.offersDelivery),requiresLogin:Boolean(merchant.requiresLogin),autoPrintOrders:Boolean(merchant.autoPrintOrders),shippingFee:Number(merchant.shippingFee)>0?String(merchant.shippingFee):'',showProductPrices:merchant.showProductPrices!==false,showProductQuantities:merchant.showProductQuantities!==false}))
 const [notice,setNotice]=useState(null),[busy,setBusy]=useState(false)
 const save=async e=>{e.preventDefault();if(busy)return;setBusy(true);setNotice(null);try{const fee=form.shippingFee===''?0:Number(form.shippingFee);if(!Number.isFinite(fee)||fee<0||fee>9999999999.99||Math.abs(fee*100-Math.round(fee*100))>.00001)throw new Error('اكتب سعر دليفري صحيحاً بحد أقصى منزلتين عشريتين');await onSave(form);setNotice({type:'success',text:'تم حفظ الإعدادات'})}catch(e){setNotice({type:'error',text:e.message})}finally{setBusy(false)}}
 const copy=async(value,label)=>{try{await navigator.clipboard.writeText(value);setNotice({type:'success',text:'تم نسخ '+label})}catch{setNotice({type:'error',text:'تعذر النسخ تلقائياً، يمكنك تحديد النص ونسخه يدوياً'})}}
 const field=(key,label,maxLength=150)=><TextField label={label} value={form[key]} inputProps={{maxLength}} onChange={e=>setForm(p=>({...p,[key]:e.target.value}))}/>
 return <Paper component="form" onSubmit={save} className="content-panel settings-panel">
  <Typography fontWeight={900} fontSize={20} mb={3}>بيانات المتجر</Typography>
  <Box className="settings-fields">{field('name','اسم المتجر')}{field('phone','رقم الهاتف',16)}
   <TextField label="كود التاجر" value={merchant.code||''} InputProps={{readOnly:true,endAdornment:<InputAdornment position="end"><Tooltip title="نسخ كود التاجر"><IconButton aria-label="نسخ كود التاجر" disabled={!merchant.code} onClick={()=>copy(merchant.code,'كود التاجر')}><ContentCopyRounded/></IconButton></Tooltip></InputAdornment>}}/>
  </Box>
  <Divider sx={{my:3}}/><Typography fontWeight={900}>طريقة طلب العملاء</Typography><FormControlLabel control={<Switch checked={form.requiresLogin} onChange={e=>setForm(p=>({...p,requiresLogin:e.target.checked}))}/>} label="إلزام تسجيل الدخول قبل الطلب"/><Typography variant="body2" color="text.secondary">عند إيقافه يمكن الطلب كضيف أو بحساب. عند تفعيله لا يُقبل طلب بدون تسجيل دخول، ويظل تصفح المنتجات متاحاً للجميع.</Typography><FormControlLabel control={<Switch checked={form.autoPrintOrders} onChange={e=>setForm(p=>({...p,autoPrintOrders:e.target.checked}))}/>} label="الطباعة التلقائية للأوردرات"/><TextField type="number" label="سعر الدليفري الافتراضي (اختياري)" value={form.shippingFee} onChange={e=>setForm(p=>({...p,shippingFee:e.target.value}))} helperText="يُضاف لطلبات الشحن الجديدة فقط. اتركه فارغاً لتحديد السعر لكل فاتورة على حدة." inputProps={{min:0,max:9999999999.99,step:.01}} sx={{mt:2,mb:2}}/><StoreQrCode merchant={merchant}/>
  <Divider sx={{my:3}}/><Typography fontWeight={900} mb={1}>حسابات البنك ووسائل التحويل</Typography>
  <Typography color="text.secondary" variant="body2" mb={2}>أضف حسابات استلام التحويلات التي تستخدمها في متجرك.</Typography>
  <Box className="settings-fields">{paymentFields.map(([key,label,maxLength])=><TextField key={key} label={label} value={form[key]} inputProps={{maxLength,dir:'auto'}} onChange={e=>setForm(p=>({...p,[key]:e.target.value}))} InputProps={{endAdornment:<InputAdornment position="end"><IconButton aria-label={'نسخ '+label} disabled={!form[key]} onClick={()=>copy(form[key],label)}><ContentCopyRounded/></IconButton></InputAdornment>}}/>)}</Box>
  <Divider sx={{my:3}}/><Typography fontWeight={900}>خدمة الديلفري</Typography>
  <Typography color="text.secondary" variant="body2">فعّل الخدمة ليظهر متجرك ضمن مكاتب الديلفري ويستقبل طلبات توصيل من المتاجر الأخرى.</Typography>
  <FormControlLabel control={<Switch checked={form.offersDelivery} onChange={e=>setForm(p=>({...p,offersDelivery:e.target.checked}))}/>} label="استقبال طلبات الديلفري من المتاجر"/>
  <Divider sx={{my:3}}/><Typography fontWeight={900} mb={1}>عرض المنتجات للعملاء</Typography>
  <Typography color="text.secondary" variant="body2" mb={2}>تحكم في البيانات الظاهرة في شاشة إنشاء الطلب. تظل الأسعار والكميات متاحة لك كتاجر.</Typography>
  <Box className="visibility-settings"><FormControlLabel control={<Switch checked={form.showProductPrices} onChange={e=>setForm(p=>({...p,showProductPrices:e.target.checked}))}/>} label="إظهار أسعار المنتجات"/><FormControlLabel control={<Switch checked={form.showProductQuantities} onChange={e=>setForm(p=>({...p,showProductQuantities:e.target.checked}))}/>} label="إظهار الكميات المتاحة"/></Box>
  {notice&&<Alert severity={notice.type} sx={{mt:2}}>{notice.text}</Alert>}<Button type="submit" variant="contained" sx={{mt:3}} disabled={busy}>{busy?'جار الحفظ…':'حفظ الإعدادات'}</Button>
 </Paper>
}
