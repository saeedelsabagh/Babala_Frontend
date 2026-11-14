import React,{useCallback,useEffect,useState} from 'react'
import {Alert,Badge,Box,Button,CircularProgress,IconButton,Menu,MenuItem,Paper,Snackbar,Toolbar,Typography} from '@mui/material'
import {LogoutRounded,NotificationsNoneRounded,RefreshRounded} from '@mui/icons-material'
import {api,authenticate} from './api/client'
import {mapUser,mapMerchant,mapProduct,mapOrder,mapCustomer,mapComplaint,mapNotification} from './api/mappers'
import {useApiPage,useDebounced} from './hooks/useApiPage'
import {useApiResource} from './hooks/useApiResource'
import {AuthPage} from './components/AuthPage'
import {Sidebar} from './components/Sidebar'
import {Topbar} from './components/Topbar'
import {ThemeToggle} from './components/ThemeToggle'
import {DashboardPage} from './components/DashboardPage'
import {ProductsPage} from './components/ProductsPage'
import {OrdersPage} from './components/OrdersPage'
import {CustomersPage} from './components/CustomersPage'
import {ShipmentsPage} from './components/ShipmentsPage'
import {SettingsPage} from './components/SettingsPage'
import {CustomerPortalPage} from './components/CustomerPortalPage'
import {OrderDetailsDialog} from './components/OrderDetailsDialog'
import {ServerPagination,PageState} from './components/ServerPagination'
const nav=[{id:'dashboard',label:'لوحة التحكم'},{id:'orders',label:'الأوردرات'},{id:'products',label:'المنتجات والأصناف'},{id:'customers',label:'العملاء'},{id:'shipments',label:'الشحنات'},{id:'settings',label:'إعدادات المتجر'}]
export default function App({mode,onToggleTheme}){
 const [session,setSession]=useState(null),[ready,setReady]=useState(false),[bootError,setBootError]=useState(''),[notice,setNotice]=useState(null)
 const restore=useCallback(async()=>{setReady(false);setBootError('');try{setSession(mapUser(await api('/auth/me',{quiet401:true})))}catch(e){setSession(null);if(e.status!==401)setBootError(e.message)}finally{setReady(true)}},[])
 useEffect(()=>{restore();const expired=()=>{setSession(null);setNotice({type:'warning',text:'انتهت الجلسة. سجل دخولك مرة أخرى'})};window.addEventListener('babala:unauthorized',expired);return()=>window.removeEventListener('babala:unauthorized',expired)},[restore])
 const login=async payload=>{const user=await authenticate(payload);setSession(mapUser(user));setBootError('')}
 const logout=async()=>{try{await api('/auth/logout',{method:'POST'});setSession(null)}catch(e){setNotice({type:'error',text:e.message})}}
 if(!ready)return <Box className="connection-screen"><CircularProgress/><Typography>جار التحقق من الجلسة…</Typography></Box>
 return <>{!session?<>{bootError&&<Alert severity="error" action={<Button onClick={restore}>إعادة الاتصال</Button>}>{bootError}</Alert>}<AuthPage onAuthenticate={login}/></>:session.role==='customer'?<CustomerPortalPage key={session.userId} session={session} mode={mode} onToggleTheme={onToggleTheme} onLogout={logout}/>:<MerchantWorkspace key={session.userId} session={session} mode={mode} onToggleTheme={onToggleTheme} onLogout={logout} onNotice={setNotice}/>}
 <Snackbar open={Boolean(notice)} autoHideDuration={5000} onClose={()=>setNotice(null)}><Alert severity={notice?.type||'success'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>
}
function MerchantWorkspace({session,mode,onToggleTheme,onLogout,onNotice}){
 const [page,setPage]=useState(()=>{try{const p=localStorage.getItem('babala-page-'+session.userId);return nav.some(n=>n.id===p)?p:'dashboard'}catch{return 'dashboard'}})
 const [shipmentView,setShipmentView]=useState('SHIPPING')
 const [search,setSearch]=useState(''),[revision,setRevision]=useState(0),[mobileOpen,setMobileOpen]=useState(false),[notificationAnchor,setNotificationAnchor]=useState(null),[selected,setSelected]=useState(null),[detailOpen,setDetailOpen]=useState(false)
 const query=useDebounced(search)
 const refresh=useCallback(()=>setRevision(x=>x+1),[])
 useEffect(()=>{localStorage.setItem('babala-page-'+session.userId,page)},[page,session.userId])
 const navigate=id=>{setPage(id);setSearch('');setMobileOpen(false)}
 const profile=useApiResource('/merchant/me',revision)
 const summary=useApiResource(page==='dashboard'?'/merchant/dashboard':null,revision,true)
 const merchant=profile.data?{...session,...mapMerchant(profile.data.merchant),...profile.data.settings,bankAccount:profile.data.bankAccount}:session
 const products=useApiPage(page==='products'?'/merchants/'+session.id+'/products':null,{query},mapProduct,revision)
 const orders=useApiPage(page==='orders'?'/merchant/orders':null,{query,view:'ACTIVE'},mapOrder,revision)
 const customers=useApiPage(page==='customers'?'/merchant/customers':null,{query},mapCustomer,revision)
 const complaints=useApiPage(page==='dashboard'?'/complaints':null,{},mapComplaint,revision)
 const shipments=useApiPage(page==='shipments'?'/merchant/orders':null,{view:shipmentView},mapOrder,revision)
 const notifications=useApiPage(notificationAnchor?'/notifications':null,{},mapNotification,revision)
 const unread=useApiResource('/notifications/unread-count',revision,true)
 const report=e=>onNotice({type:'error',text:e.message})
 const openOrder=async order=>{try{setSelected(mapOrder(await api('/orders/'+(order.id||order))));setDetailOpen(true)}catch(e){report(e)}}
 const changeStatus=async(id,status,version)=>{try{setSelected(mapOrder(await api('/merchant/orders/'+id+'/status',{method:'PATCH',body:{status,version}})));refresh()}catch(e){if(e.status===409){setSelected(mapOrder(await api('/orders/'+id)));refresh()}throw e}}
 const resolveComplaint=async(c,status)=>{try{await api('/complaints/'+c.id+'/status',{method:'PATCH',body:{status:status.toUpperCase(),version:c.version}});refresh()}catch(e){report(e);if(e.status===409)refresh()}}
 const addComplaint=async payload=>{await api('/complaints',{method:'POST',body:{merchantId:Number(session.id),customerId:Number(payload.customerId),subject:payload.subject,message:payload.message}});refresh();onNotice({type:'success',text:'تم حفظ الشكوى'})}
 const saveSettings=async form=>{
  const current=profile.data
  if(!current)throw new Error('انتظر تحميل بيانات المتجر')
  await api('/merchant/me',{method:'PUT',body:{businessName:form.name.trim(),phone:form.phone,bankAccount:form.bankAccount||null,description:current.merchant.description,governorate:current.merchant.governorate,city:current.merchant.city,street:current.merchant.street}})
  await api('/merchant/settings',{method:'PUT',body:{...current.settings,showProductPrices:form.showProductPrices,showProductQuantities:form.showProductQuantities}})
  refresh();onNotice({type:'success',text:'تم حفظ إعدادات المتجر'})
 }
 const createProduct=async payload=>{await api('/merchant/products',{method:'POST',body:payload});setSearch('');products.setPage(0);refresh();onNotice({type:'success',text:'تم إضافة المنتج'})}
 const updateProduct=async(id,payload)=>{try{await api('/merchant/products/'+id,{method:'PUT',body:payload});refresh()}catch(e){if(e.status===409)refresh();throw e}}
 const updateStock=async(id,payload)=>{try{await api('/merchant/products/'+id+'/stock',{method:'PUT',body:payload});refresh()}catch(e){if(e.status===409)refresh();throw e}}
 const openNotification=async notification=>{try{await api('/notifications/'+notification.id+'/read',{method:'PATCH'});refresh();setNotificationAnchor(null);if(notification.orderId)await openOrder(notification.orderId)}catch(e){report(e)}}
 const title=nav.find(n=>n.id===page)?.label
 return <Box className="app-shell"><Topbar title={title} onMenu={()=>setMobileOpen(true)} searchValue={search} onSearchChange={['products','orders','customers'].includes(page)?setSearch:undefined} actions={<><ThemeToggle mode={mode} onToggle={onToggleTheme}/><IconButton onClick={refresh} aria-label="تحديث البيانات"><RefreshRounded/></IconButton><IconButton aria-label="الإشعارات" onClick={e=>setNotificationAnchor(e.currentTarget)}><Badge badgeContent={unread.data?.count||0} color="error"><NotificationsNoneRounded/></Badge></IconButton><IconButton aria-label="تسجيل الخروج" onClick={onLogout}><LogoutRounded/></IconButton></>}/>
 <Sidebar pages={nav} active={page} onNavigate={navigate} merchant={merchant} mobileOpen={mobileOpen} onClose={()=>setMobileOpen(false)}/>
 <Menu anchorEl={notificationAnchor} open={Boolean(notificationAnchor)} onClose={()=>setNotificationAnchor(null)} PaperProps={{sx:{width:380,maxWidth:'94vw',p:1}}}><Typography sx={{p:1}} fontWeight={900}>الإشعارات</Typography><PageState source={notifications}/>{notifications.data.content.map(n=><MenuItem key={n.id} onClick={()=>openNotification(n)} sx={{whiteSpace:'normal',opacity:n.read ? 0.65 : 1}}><Box><Typography fontWeight={800}>{n.title}</Typography><Typography variant="body2">{n.message}</Typography></Box></MenuItem>)}{!notifications.loading&&!notifications.data.content.length&&<MenuItem disabled>لا توجد إشعارات</MenuItem>}<ServerPagination source={notifications} label="الإشعارات"/></Menu>
 <Box component="main" className="main-content"><Toolbar className="topbar-spacer"/><Box className="page-body"><Typography className="welcome-line">مرحباً، {merchant.name}</Typography>{profile.error&&<Alert severity="error">{profile.error}</Alert>}
 {page==='dashboard'&&<DashboardPage summary={summary} complaintsSource={complaints} onResolveComplaint={resolveComplaint} onNavigate={navigate} revision={revision}/>}
 {page==='products'&&<ProductsPage source={products} onCreateProduct={createProduct} onUpdateProduct={updateProduct} onUpdateStock={updateStock}/>}
 {page==='orders'&&<OrdersPage source={orders} onOpenOrder={openOrder}/>}
 {page==='customers'&&<CustomersPage source={customers} onAddComplaint={addComplaint} onResolveComplaint={resolveComplaint} onOpenOrder={openOrder} revision={revision}/>}
 {page==='shipments'&&<ShipmentsPage source={shipments} view={shipmentView} onViewChange={setShipmentView} onOpenOrder={openOrder}/>}
 {page==='settings'&&(profile.data?<SettingsPage key={session.id} merchant={merchant} onSave={saveSettings}/>:<CircularProgress/>)}
 </Box></Box><OrderDetailsDialog open={detailOpen} order={selected} onClose={()=>setDetailOpen(false)} onStatusChange={changeStatus} onReload={()=>openOrder(selected)}/></Box>
}
