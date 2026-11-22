import React,{useState} from 'react'
import {Alert,Box,Button,Container,Paper,TextField,Typography} from '@mui/material'
import {api} from '../api/client'
import {Brand} from './Brand'
import {passwordError,passwordHint} from '../utils/password'
export function AccountRecoveryPage({onBack}){
 const [email,setEmail]=useState(''),[code,setCode]=useState(''),[requested,setRequested]=useState(false),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[done,setDone]=useState(false),[busy,setBusy]=useState(false)
 const reset=requested
 const requestCode=async()=>{await api('/auth/forgot-password-code',{method:'POST',body:{email:email.trim()},quiet401:true});setRequested(true);setNotice('لو الإيميل مرتبط بحساب، هيوصلك كود من ٨ أرقام. راجع الوارد وSpam. الكود صالح ١٥ دقيقة.');setCode('')}
 const submit=async event=>{event.preventDefault();if(busy)return;setError('');if(reset){if(passwordError(password))return setError(passwordError(password));if(password!==confirm)return setError('كلمة المرور وتأكيدها غير متطابقين');if(!/^[0-9]{8}$/.test(code))return setError('اكتب كود الاسترجاع المكوّن من ٨ أرقام')}
  setBusy(true);try{if(!requested)await requestCode();else{await api('/auth/reset-password-code',{method:'POST',body:{email:email.trim(),code,password},quiet401:true});setDone(true);setPassword('');setConfirm('');setCode('');window.history.replaceState(null,'',window.location.pathname+window.location.search)}}catch(e){setError(e.message)}finally{setBusy(false)}}
 const resend=async()=>{setBusy(true);setError('');try{await requestCode()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <Container maxWidth="sm" sx={{py:{xs:3,sm:7}}}><Paper component="form" onSubmit={submit} sx={{p:{xs:2.5,sm:4},borderRadius:3,display:'grid',gap:3}}><Box sx={{display:'flex',justifyContent:'center'}}><Brand/></Box><Typography component="h1" fontWeight={900} fontSize={26}>{reset?'تعيين كلمة مرور جديدة':'نسيت بيانات الدخول؟'}</Typography>
 {error&&<Alert severity="error">{error}</Alert>}{done?<Alert severity="success">تم تغيير كلمة المرور وإلغاء الجلسات القديمة. سجل الدخول بكلمة المرور الجديدة</Alert>:<>
 {!requested&&<><Typography color="text.secondary">اكتب إيميل حسابك لإرسال كود استرجاع كلمة المرور. لو نسيت الإيميل، تقدر تسجل الدخول برقم الموبايل وكلمة المرور.</Typography><TextField required type="email" label="البريد الإلكتروني" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} inputProps={{maxLength:150}}/></>}
 {requested&&<><Alert severity="info">{notice}</Alert><Typography dir="ltr" sx={{overflowWrap:'anywhere',textAlign:'center'}}>{email.trim()}</Typography><TextField required label="كود الاسترجاع" value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,'').slice(0,8))} autoComplete="one-time-code" helperText="الكود من رسالة Babala - Password reset code، ويمكن استخدامه مرة واحدة" inputProps={{inputMode:'numeric',pattern:'[0-9]{8}',minLength:8,maxLength:8,dir:'ltr',style:{textAlign:'center',fontSize:24,letterSpacing:4}}}/></>}
 {reset&&<><TextField required type="password" label="كلمة المرور الجديدة" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} helperText={passwordHint} inputProps={{minLength:8,maxLength:72}}/><TextField required type="password" label="تأكيد كلمة المرور الجديدة" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} inputProps={{minLength:8,maxLength:72}}/></>}
 <Button type="submit" variant="contained" size="large" disabled={busy}>{busy?'جار التنفيذ…':reset?'تأكيد الكود وحفظ كلمة المرور':'إرسال كود الاسترجاع'}</Button>
 {requested&&<Box sx={{display:'flex',gap:1,flexWrap:'wrap'}}><Button disabled={busy} onClick={resend}>إعادة إرسال الكود</Button><Button disabled={busy} onClick={()=>{setRequested(false);setCode('');setPassword('');setConfirm('');setNotice('');setError('')}}>تعديل الإيميل</Button><Typography variant="caption" color="text.secondary">انتظر دقيقة قبل طلب كود جديد. بعد ٥ محاولات خاطئة يلزم طلب كود جديد.</Typography></Box>}
 </>}
 <Button disabled={busy} onClick={onBack}>الرجوع لتسجيل الدخول</Button></Paper></Container>
}
