import React,{useState} from 'react'
import {Alert,AppBar,Box,Button,CircularProgress,Container,Divider,IconButton,InputAdornment,Paper,TextField,Toolbar,Typography} from '@mui/material'
import {AdminPanelSettingsRounded,LogoutRounded,VisibilityRounded,VisibilityOffRounded} from '@mui/icons-material'
import {Brand} from './Brand'
import {ThemeToggle} from './ThemeToggle'
import {useApiResource} from '../hooks/useApiResource'
import {api} from '../api/client'
import {AdminConsole} from './AdminConsole'
import {passwordError,passwordHint} from '../utils/password'
export function AdminWorkspace({mode,onToggleTheme,onLogout,onSaved}){
 const profile=useApiResource('/admin/profile')
 return <AdminConsole mode={mode} onToggleTheme={onToggleTheme} onLogout={onLogout} profile={profile} profileForm={profile.data?<AdminProfile key={profile.data.id} profile={profile.data} onSaved={onSaved}/>:null}/>
}
function AdminProfile({profile,onSaved}){
 const [form,setForm]=useState({name:profile.name||'',email:profile.email||'',phone:profile.phone||'',currentPassword:'',newPassword:'',confirmPassword:''})
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[visible,setVisible]=useState(false)
 const change=key=>event=>setForm(value=>({...value,[key]:event.target.value}))
 const submit=async event=>{event.preventDefault();if(busy)return;setError('');if(form.newPassword!==form.confirmPassword)return setError('كلمة المرور الجديدة وتأكيدها غير متطابقين');if(form.newPassword&&passwordError(form.newPassword))return setError(passwordError(form.newPassword));if(new TextEncoder().encode(form.newPassword).length>72)return setError('كلمة المرور يجب ألا تتجاوز 72 بايت');setBusy(true);try{await api('/admin/profile',{method:'PUT',body:{name:form.name.trim(),email:form.email.trim(),phone:form.phone.trim()||null,currentPassword:form.currentPassword,newPassword:form.newPassword||null}});onSaved()}catch(e){setError(e.message)}finally{setBusy(false)}}
 const passwordField=(key,label,required=false)=><TextField label={label} type={visible?'text':'password'} value={form[key]} onChange={change(key)} required={required} helperText={key==='newPassword'?passwordHint:undefined} autoComplete={key==='currentPassword'?'current-password':'new-password'} inputProps={{minLength:required?1:8,maxLength:72}} InputProps={key==='currentPassword'?{endAdornment:<InputAdornment position="end"><IconButton aria-label={visible?'إخفاء كلمات المرور':'إظهار كلمات المرور'} onClick={()=>setVisible(value=>!value)} edge="end">{visible?<VisibilityOffRounded/>:<VisibilityRounded/>}</IconButton></InputAdornment>}:undefined}/>
 return <Paper component="form" onSubmit={submit} sx={{p:{xs:2,sm:4},borderRadius:3}}><Box sx={{display:'flex',gap:1,alignItems:'center',mb:1}}><AdminPanelSettingsRounded color="primary"/><Typography component="h2" fontWeight={900} fontSize={22}>إعدادات حساب الأدمن</Typography></Box><Typography color="text.secondary" mb={3}>مرحباً، {profile.name||'مدير المنصة'}</Typography>{error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
 <Box component="fieldset" disabled={busy} sx={{border:0,p:0,m:0,minWidth:0,display:'grid',gap:3}}><TextField required label="الاسم" value={form.name} onChange={change('name')} autoComplete="name" inputProps={{maxLength:150}}/><TextField required type="email" label="البريد الإلكتروني (اسم الدخول)" value={form.email} onChange={change('email')} autoComplete="username" inputProps={{maxLength:150,dir:'ltr'}}/><TextField label="رقم الموبايل (اختياري)" value={form.phone} onChange={change('phone')} autoComplete="tel" type="tel" inputProps={{pattern:'[+]?[0-9]{8,15}',maxLength:16,dir:'ltr'}}/>
 <Divider/><Typography fontWeight={800}>تغيير كلمة المرور</Typography><Typography variant="body2" color="text.secondary">اترك كلمة المرور الجديدة فارغة إذا كنت تريد تعديل بياناتك فقط.</Typography>{passwordField('newPassword','كلمة المرور الجديدة')}{passwordField('confirmPassword','تأكيد كلمة المرور الجديدة')}
 <Divider/>{passwordField('currentPassword','كلمة المرور الحالية',true)}<Alert severity="info">بعد الحفظ سيتم تسجيل الخروج من جميع أجهزتك. سجل الدخول مرة أخرى بالبيانات الجديدة.</Alert><Button type="submit" variant="contained" disabled={busy} size="large">{busy?'جار الحفظ…':'حفظ بيانات الأدمن'}</Button></Box></Paper>
}
