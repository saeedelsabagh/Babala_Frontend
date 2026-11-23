import React,{useCallback,useEffect,useState} from 'react'
import {Alert,Badge,Box,Button,CircularProgress,IconButton,Snackbar,Toolbar,Tooltip,Typography} from '@mui/material'
import {LogoutRounded,NotificationsNoneRounded,RefreshRounded} from '@mui/icons-material'
import {api,authenticate} from './api/client'
import {mapUser,mapMerchant,mapProduct,mapOrder,mapInbox,mapCustomer,mapComplaint} from './api/mappers'
import {useApiPage,useDebounced} from './hooks/useApiPage'
import {useApiResource} from './hooks/useApiResource'
import {AuthPage} from './components/AuthPage'
import {AccountRecoveryPage} from './components/AccountRecoveryPage'
import {AdminWorkspace} from './components/AdminWorkspace'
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
import {DeliveryOfficeDialog} from './components/DeliveryOfficeDialog'
import {DeliveryRequestDialog} from './components/DeliveryRequestDialog'
import {LowStockPage} from './components/LowStockPage'
import {PublicStorePage} from './components/PublicStorePage'
const nav=[{id:'dashboard',label:'لوحة التحكم'},{id:'orders',label:'الأوردرات'},{id:'products',label:'المنتجات والأصناف'},{id:'customers',label:'العملاء'},{id:'shipments',label:'الشحنات'},{id:'lowStock',label:'منتجات قرب النفاد'},{id:'settings',label:'إعدادات المتجر'}]
export default function App({mode,onToggleTheme}){
 const [loginOpen,setLoginOpen]=useState(false),[browsing,setBrowsing]=useState(true)
 const [storeCode,setStoreCode]=useState(()=>new URLSearchParams(window.location.search).get('store'))
 const [accountAction,setAccountAction]=useState(null)
 const [session,setSession]=useState(null),[ready,setReady]=useState(false),[bootError,setBootError]=useState(''),[notice,setNotice]=useState(null)
 const restore=useCallback(async()=>{setReady(false);setBootError('');try{setSession(mapUser(await api('/auth/me',{quiet401:true})))}catch(e){setSession(null);if(e.status!==401)setBootError(e.message)}finally{setReady(true)}},[])
 useEffect(()=>{restore();const expired=()=>{setSession(null);setNotice({type:'warning',text:'انتهت الجلسة. سجل دخولك مرة أخرى'})};window.addEventListener('babala:unauthorized',expired);return()=>window.removeEventListener('babala:unauthorized',expired)},[restore])
 const login=async payload=>{const user=await authenticate(payload);setSession(mapUser(user));setBootError('');setLoginOpen(false)}
 const logout=async()=>{try{await api('/auth/logout',{method:'POST'});setSession(null);setBrowsing(true)}catch(e){setNotice({type:'error',text:e.message})}}
 if(!accountAction&&!loginOpen&&(storeCode||(!session||session.role==='customer')&&browsing))return <PublicStorePage code={storeCode} session={session} onLogin={()=>setLoginOpen(true)} onLogout={logout} onAccount={()=>{setStoreCode(null);setBrowsing(false)}} onChoose={code=>{setStoreCode(code);const url=new URL(window.location.href);code?url.searchParams.set('store',code):url.searchParams.delete('store');window.history.replaceState(null,'',url.pathname+url.search)}} onEnter={id=>{sessionStorage.setItem('babala-store-target',String(id));if(session?.role==='customer')localStorage.setItem('babala-customer-merchant-'+session.userId,String(id));setStoreCode(null);setBrowsing(false);if(!session)setLoginOpen(true)}}/>
 if(accountAction)return <AccountRecoveryPage key={accountAction.mode} onBack={()=>{window.history.replaceState(null,'',window.location.pathname+window.location.search);setAccountAction(null);restore()}}/>
 if(!ready)return <Box className="connection-screen"><CircularProgress/><Typography>جار التحقق من الجلسة…</Typography></Box>
 return <>{!session?<>{bootError&&<Alert severity="error" action={<Button onClick={restore}>إعادة الاتصال</Button>}>{bootError}</Alert>}<AuthPage onAuthenticate={login} onForgot={()=>setAccountAction({mode:'forgot-password'})}/><Button sx={{display:'block',mx:'auto',mb:3}} onClick={()=>{setLoginOpen(false);setBrowsing(true)}}>الرجوع للبحث عن المتاجر</Button></>:['admin','super_admin'].includes(session.role)?<AdminWorkspace key={session.userId} mode={mode} onToggleTheme={onToggleTheme} onLogout={logout} onSaved={()=>{setSession(null);setNotice({type:'success',text:'تم حفظ بيانات الأدمن. سجل الدخول بالبيانات الجديدة'})}}/>:session.role==='customer'?<CustomerPortalPage key={session.userId} session={session} mode={mode} onToggleTheme={onToggleTheme} onLogout={logout}/>:<MerchantWorkspace key={session.userId} session={session} mode={mode} onToggleTheme={onToggleTheme} onLogout={logout} onNotice={setNotice}/>}
 <Snackbar open={Boolean(notice)} autoHideDuration={5000} onClose={()=>setNotice(null)}><Alert severity={notice?.type||'success'} onClose={()=>setNotice(null)}>{notice?.text}</Alert></Snackbar></>
}
function MerchantWorkspace({session,mode,onToggleTheme,onLogout,onNotice}){
 const [page,setPage]=useState(()=>{try{const p=localStorage.getItem('babala-page-'+session.userId);return nav.some(n=>n.id===p)?p:'dashboard'}catch{return 'dashboard'}})
 const [shipmentView,setShipmentView]=useState('SHIPPING')
 const [search,setSearch]=useState(''),[revision,setRevision]=useState(0),[mobileOpen,setMobileOpen]=useState(false),[deliveryOrder,setDeliveryOrder]=useState(null),[incomingOrder,setIncomingOrder]=useState(null),[selected,setSelected]=useState(null),[detailOpen,setDetailOpen]=useState(false)
 const query=useDebounced(search)
 const refresh=useCallback(()=>setRevision(x=>x+1),[])
 useEffect(()=>{localStorage.setItem('babala-page-'+session.userId,page)},[page,session.userId])
 const navigate=id=>{setPage(id);setSearch('');setMobileOpen(false);refresh()}
 const profile=useApiResource('/merchant/me',revision)
 const summary=useApiResource(page==='dashboard'?'/merchant/dashboard':null,revision)
 const merchant=profile.data?{...session,...mapMerchant(profile.data.merchant),...profile.data.settings,...Object.fromEntries(['bankAccount','bankName','accountHolder','iban','instapayAddress','vodafoneCash','walletName','walletNumber'].map(key=>[key,profile.data[key]]))}:session
 const products=useApiPage(page==='products'?'/merchants/'+session.id+'/products':null,{query},mapProduct,revision)
 const orders=useApiPage(page==='orders'?'/merchant/orders/inbox':null,{query},mapInbox,revision)
 const customers=useApiPage(page==='customers'?'/merchant/customers':null,{query},mapCustomer,revision)
 const complaints=useApiPage(page==='dashboard'?'/complaints':null,{},mapComplaint,revision)
 const shipments=useApiPage(page==='shipments'?'/merchant/orders':null,{view:shipmentView,status:merchant.offersDelivery&&shipmentView==='PICKUP'?'COMPLETED':undefined},mapOrder,revision)
 const newOrders=useApiResource('/merchant/orders/new-count',revision)
 const deliveryPending=useApiResource('/merchant/delivery-requests/pending-count',revision)
 const lowStock=useApiPage(page==='lowStock'?'/merchant/products/low-stock':null,{},mapProduct,revision)
 const report=e=>onNotice({type:'error',text:e.message})
 const openOrder=async order=>{if(order.deliveryRequest){setIncomingOrder(order.deliveryRequest);return}try{setSelected(mapOrder(await api('/orders/'+(order.id||order))));setDetailOpen(true)}catch(e){report(e)}}
 const changeStatus=async(id,status,version)=>{try{setSelected(mapOrder(await api('/merchant/orders/'+id+'/status',{method:'PATCH',body:{status,version}})));refresh()}catch(e){if(e.status===409){setSelected(mapOrder(await api('/orders/'+id)));refresh()}throw e}}
 const resolveComplaint=async(c,status)=>{try{await api('/complaints/'+c.id+'/status',{method:'PATCH',body:{status:status.toUpperCase(),version:c.version}});refresh()}catch(e){report(e);if(e.status===409)refresh()}}
 const addComplaint=async payload=>{await api('/complaints',{method:'POST',body:{merchantId:Number(session.id),customerId:Number(payload.customerId),subject:payload.subject,message:payload.message}});refresh();onNotice({type:'success',text:'تم حفظ الشكوى'})}
 const saveSettings=async form=>{
  const current=profile.data
  if(!current)throw new Error('انتظر تحميل بيانات المتجر')
  await api('/merchant/me',{method:'PUT',body:{businessName:form.name.trim(),phone:form.phone,bankAccount:form.bankAccount.trim()||null,...Object.fromEntries(['bankName','accountHolder','instapayAddress','vodafoneCash','walletName','walletNumber'].map(key=>[key,form[key]?.trim()||null])),iban:form.iban.replace(/\s/g,'').toUpperCase()||null,offersDelivery:form.offersDelivery,description:current.merchant.description,governorate:current.merchant.governorate,city:current.merchant.city,street:current.merchant.street}})
  await api('/merchant/settings',{method:'PUT',body:{...current.settings,showProductPrices:form.showProductPrices,showProductQuantities:form.showProductQuantities,requiresLogin:form.requiresLogin,autoPrintOrders:form.autoPrintOrders,shippingFee:form.shippingFee===''?0:Number(form.shippingFee)}})
  refresh();onNotice({type:'success',text:'تم حفظ إعدادات المتجر'})
 }
 const createProduct=async payload=>{await api('/merchant/products',{method:'POST',body:payload});setSearch('');products.setPage(0);refresh();onNotice({type:'success',text:'تم إضافة المنتج'})}
 const updateProduct=async(id,payload)=>{try{await api('/merchant/products/'+id,{method:'PUT',body:payload});refresh()}catch(e){if(e.status===409)refresh();throw e}}
 const updateStock=async(id,payload)=>{try{await api('/merchant/products/'+id+'/stock',{method:'PUT',body:payload});refresh()}catch(e){if(e.status===409)refresh();throw e}}
 const openDelivery=async order=>{if(order.deliveryRequest){setDeliveryOrder({...order,address:order.deliveryRequest.destination,deliveryAddress:order.deliveryRequest.destination});return}try{setDeliveryOrder(mapOrder(await api('/orders/'+order.id)))}catch(e){report(e)}}
 const deliveryStatus=async(request,status)=>{try{await api('/merchant/delivery-requests/'+request.id+'/status',{method:'PATCH',body:{status,version:request.version}});refresh()}catch(e){if(e.status===409)refresh();throw e}}
 const title=nav.find(n=>n.id===page)?.label
 return <Box className="app-shell"><Topbar title={title} onMenu={()=>setMobileOpen(true)} searchValue={search} onSearchChange={['products','orders','customers'].includes(page)?setSearch:undefined} actions={<><ThemeToggle mode={mode} onToggle={onToggleTheme}/><IconButton onClick={refresh} aria-label="تحديث البيانات"><RefreshRounded/></IconButton><Tooltip title={'الأوردرات المطلوبة للتجهيز: '+((newOrders.data?.count||0)+(deliveryPending.data?.count||0))} arrow><Box component="span" role="status" aria-label={'الأوردرات الجديدة: '+((newOrders.data?.count||0)+(deliveryPending.data?.count||0))} sx={{display:'inline-flex',alignItems:'center',px:1.5}}><Badge showZero badgeContent={(newOrders.data?.count||0)+(deliveryPending.data?.count||0)} color="error"><NotificationsNoneRounded color="action"/></Badge></Box></Tooltip><IconButton aria-label="تسجيل الخروج" onClick={onLogout}><LogoutRounded/></IconButton></>}/>
 <Sidebar pages={nav} active={page} onNavigate={navigate} merchant={merchant} mobileOpen={mobileOpen} onClose={()=>setMobileOpen(false)}/>
 <Box component="main" className="main-content"><Toolbar className="topbar-spacer"/><Box className="page-body"><Typography className="welcome-line">مرحباً، {merchant.name}</Typography>{profile.error&&<Alert severity="error">{profile.error}</Alert>}
 {page==='dashboard'&&<DashboardPage summary={summary} complaintsSource={complaints} onResolveComplaint={resolveComplaint} onNavigate={navigate} revision={revision}/>}
 {page==='products'&&<ProductsPage source={products} onCreateProduct={createProduct} onUpdateProduct={updateProduct} onUpdateStock={updateStock}/>}
 {page==='orders'&&<OrdersPage query={query} onChanged={refresh} deliveryOffice={merchant.offersDelivery} source={orders} onOpenOrder={openOrder} onDelivery={openDelivery}/>}
 {page==='customers'&&<CustomersPage deliveryOffice={merchant.offersDelivery} source={customers} onAddComplaint={addComplaint} onResolveComplaint={resolveComplaint} onOpenOrder={openOrder} onDelivery={openDelivery} revision={revision}/>}
 {page==='shipments'&&<ShipmentsPage deliveryOffice={merchant.offersDelivery} source={shipments} view={shipmentView} onViewChange={setShipmentView} onOpenOrder={openOrder}/>}
 {page==='lowStock'&&<LowStockPage source={lowStock} onProducts={()=>navigate('products')}/>}
 {page==='settings'&&(profile.data?<SettingsPage key={session.id} merchant={merchant} onSave={saveSettings}/>:<CircularProgress/>)}
 </Box></Box>{incomingOrder&&<DeliveryRequestDialog key={incomingOrder.id} request={incomingOrder} onClose={()=>setIncomingOrder(null)} onStatus={deliveryStatus}/>}<OrderDetailsDialog onShippingFeeSaved={updated=>{setSelected(updated);refresh()}} deliveryOffice={merchant.offersDelivery} open={detailOpen} order={selected} onClose={()=>setDetailOpen(false)} onStatusChange={changeStatus} onReload={()=>openOrder(selected)}/>{deliveryOrder&&<DeliveryOfficeDialog key={deliveryOrder.id} order={deliveryOrder} onClose={()=>setDeliveryOrder(null)} onUpdated={refresh} onSent={name=>{setDeliveryOrder(null);refresh();onNotice({type:'success',text:'تم إرسال طلب الديلفري إلى '+name})}}/>}</Box>
}
