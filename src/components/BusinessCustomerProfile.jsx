import React from 'react'
import {Alert,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,Paper,Typography} from '@mui/material'
import {CloseRounded} from '@mui/icons-material'
import {useApiPage} from '../hooks/useApiPage'
import {useApiResource} from '../hooks/useApiResource'
import {mapInbox} from '../api/mappers'
import {PageState,ServerPagination} from './ServerPagination'
import {OrderTable} from './OrderTable'
const mapRequest=request=>mapInbox({delivery:request})
export function BusinessCustomerProfile({customer,onClose,onOpenOrder,revision}){
 const profile=useApiResource('/merchant/customers/business/'+customer.id,revision)
 const requests=useApiPage('/merchant/customers/business/'+customer.id+'/requests',{},mapRequest,revision)
 const data=profile.data,store=data?.customer||customer
 return <Dialog open fullWidth maxWidth={false} PaperProps={{className:'customer-profile-dialog'}} onClose={onClose}><DialogTitle className="dialog-heading"><Box component="span">عميل تجاري · {store.fullName||store.name}</Box><IconButton aria-label="إغلاق ملف المتجر العميل" onClick={onClose}><CloseRounded/></IconButton></DialogTitle><DialogContent><PageState source={profile}/><Alert severity="info" sx={{mb:2}}>متجر يطلب منك توصيل أوردراته. يظل حسابه حساب تاجر.</Alert><Box className="customer-contact"><Typography>كود المتجر: {store.merchantCode}</Typography><Typography>رقم الموبايل: {store.phone||'غير مسجل'}</Typography><Typography>البريد الإلكتروني: {store.email}</Typography><Typography>رقم بديل: {store.backupPhone||'غير مسجل'}</Typography><Typography sx={{gridColumn:'1 / -1',overflowWrap:'anywhere'}}>عنوان الاستلام: {data?.address||'جار التحميل…'}</Typography></Box><Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',md:'repeat(4,minmax(0,1fr))'},gap:2,my:3}}>{[['طلبات التوصيل',data?.requestCount],['بانتظار القبول',data?.pendingCount],['قيد التوصيل',data?.acceptedCount],['تم التوصيل',data?.completedCount]].map(([label,value])=><Paper variant="outlined" key={label} sx={{p:2}}><Typography color="text.secondary" variant="body2">{label}</Typography><Typography fontWeight={900} fontSize={24}>{value??'…'}</Typography></Paper>)}</Box><Typography fontWeight={900} mb={2}>سجل طلبات التوصيل من المتجر</Typography><PageState source={requests}/><Box className="table-scroll"><OrderTable whatsApp orders={requests.data.content} onOpen={onOpenOrder}/></Box><ServerPagination source={requests} label="طلبات المتجر العميل"/></DialogContent><DialogActions><Button onClick={onClose}>إغلاق</Button></DialogActions></Dialog>
}
