import React,{useState} from 'react'
import {Alert,Box,Button,IconButton,Paper,Typography} from '@mui/material'
import {AddRounded,AddCommentRounded,LogoutRounded,RefreshRounded} from '@mui/icons-material'
import {api} from '../api/client'
import {mapMerchant,mapOrder,mapComplaint} from '../api/mappers'
import {useApiPage} from '../hooks/useApiPage'
import {useApiResource} from '../hooks/useApiResource'
import {Brand} from './Brand'
import {ThemeToggle} from './ThemeToggle'
import {MerchantFinder} from './MerchantFinder'
import {OrderBuilder} from './OrderBuilder'
import {OrderTable} from './OrderTable'
import {OrderDetailsDialog} from './OrderDetailsDialog'
import {ComplaintDialog} from './ComplaintDialog'
import {ComplaintsTable} from './ComplaintsTable'
import {PageState,ServerPagination} from './ServerPagination'
export function CustomerPortalPage({session,mode,onToggleTheme,onLogout}){
 const preference='babala-customer-merchant-'+session.userId
 const [merchantId,setMerchantId]=useState(()=>{try{const target=sessionStorage.getItem('babala-store-target');if(target){localStorage.setItem(preference,target);sessionStorage.removeItem('babala-store-target')}return target||localStorage.getItem(preference)||''}catch{return ''}}),[revision,setRevision]=useState(0),[builderOpen,setBuilderOpen]=useState(false),[complaintOpen,setComplaintOpen]=useState(false),[details,setDetails]=useState(null),[notice,setNotice]=useState(null)
 const merchantSource=useApiResource(merchantId?'/merchants/'+merchantId:null,revision)
 const settingsSource=useApiResource(merchantId?'/merchants/'+merchantId+'/settings':null,revision)
 const merchant=merchantSource.data?mapMerchant(merchantSource.data):null,settings=settingsSource.data
 const orders=useApiPage('/customer/orders',{},mapOrder,revision)
 const complaints=useApiPage('/complaints',{},mapComplaint,revision)
 const refresh=()=>setRevision(x=>x+1)
 const choose=m=>{setMerchantId(m.id);localStorage.setItem(preference,m.id);setNotice(null)}
 const openOrder=async order=>{try{setDetails(mapOrder(await api('/orders/'+(order.id||order))))}catch(e){setNotice({type:'error',text:e.message})}}
 const cancel=async order=>{try{setDetails(mapOrder(await api('/customer/orders/'+order.id+'/cancel',{method:'POST',body:{version:order.version}})));refresh();setNotice({type:'success',text:'تم إلغاء الطلب'})}catch(e){if(e.status===409){await openOrder(order);refresh()}throw e}}
 const submitComplaint=async payload=>{await api('/complaints',{method:'POST',body:{merchantId:Number(merchantId),subject:payload.subject,message:payload.message}});refresh();setNotice({type:'success',text:'تم إرسال الشكوى للتاجر'})}
 return <Box className="customer-portal"><Box className="customer-top"><Box className="customer-identity"><Brand/><Box><Typography fontWeight={900} className="portal-title">بوابة العميل</Typography><Typography color="text.secondary">مرحباً {session.name}</Typography></Box></Box><Box className="header-actions"><ThemeToggle mode={mode} onToggle={onToggleTheme}/><IconButton aria-label="تحديث البيانات" onClick={refresh}><RefreshRounded/></IconButton><IconButton aria-label="تسجيل الخروج" onClick={onLogout}><LogoutRounded/></IconButton></Box></Box>

 {notice&&<Alert severity={notice.type} onClose={()=>setNotice(null)} sx={{mb:2}}>{notice.text}</Alert>}
 <MerchantFinder merchant={merchant} onSelect={choose}/><PageState source={merchantSource}/><PageState source={settingsSource}/>
 <Box className="customer-orders-head"><Box><Typography fontWeight={900} fontSize={20}>طلباتي</Typography><Typography variant="body2" color="text.secondary">طلباتك عند كل الشركات وحالاتها</Typography></Box><Button variant="contained" startIcon={<AddRounded/>} disabled={!merchant||!settings?.acceptsOrders||!settings?.allowsPickup&&!settings?.allowsShipping} onClick={()=>setBuilderOpen(true)}>طلب جديد</Button></Box>
 {merchant&&settings&&!settings.acceptsOrders&&<Alert severity="info" sx={{mb:2}}>هذا المتجر لا يستقبل طلبات حالياً</Alert>}
 <Paper className="content-panel"><PageState source={orders}/><Box className="table-scroll"><OrderTable orders={orders.data.content} onOpen={openOrder}/></Box><ServerPagination source={orders} label="طلباتي"/></Paper>
 <Paper className="content-panel"><Box className="panel-head"><Typography fontWeight={900} fontSize={19}>شكاواي</Typography><Button startIcon={<AddCommentRounded/>} disabled={!merchant} onClick={()=>setComplaintOpen(true)}>إضافة شكوى</Button></Box><PageState source={complaints}/><ComplaintsTable complaints={complaints.data.content}/><ServerPagination source={complaints} label="شكاواي"/></Paper>
 {builderOpen&&merchant&&settings&&<OrderBuilder key={merchant.id} merchant={merchant} settings={settings} onClose={()=>setBuilderOpen(false)} onCreated={()=>{orders.setPage(0);refresh();setNotice({type:'success',text:'تم إرسال طلبك بنجاح'})}}/>}
 <OrderDetailsDialog key={details?.id||'none'} open={Boolean(details)} order={details} onClose={()=>setDetails(null)} onReload={()=>openOrder(details)} onCancel={cancel}/>
 {complaintOpen&&merchant&&<ComplaintDialog customer={session} onClose={()=>setComplaintOpen(false)} onSubmit={submitComplaint}/>}</Box>
}
