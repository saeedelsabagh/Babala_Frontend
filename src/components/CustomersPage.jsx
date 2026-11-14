import React,{useState} from 'react'
import {Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,Paper,Table,TableBody,TableCell,TableHead,TableRow,Tooltip,Typography} from '@mui/material'
import {AddCommentRounded,CloseRounded} from '@mui/icons-material'
import {api} from '../api/client'
import {formatAddress,mapComplaint,mapOrder} from '../api/mappers'
import {useApiPage} from '../hooks/useApiPage'
import {useApiResource} from '../hooks/useApiResource'
import {money} from '../utils/format'
import {ComplaintsTable} from './ComplaintsTable'
import {ComplaintDialog} from './ComplaintDialog'
import {OrderTable} from './OrderTable'
import {PageState,ServerPagination} from './ServerPagination'
export function CustomersPage({source,onAddComplaint,onResolveComplaint,onOpenOrder,revision}){
 const [selected,setSelected]=useState(null),[complaintCustomer,setComplaintCustomer]=useState(null)
 return <><Paper className="content-panel"><Box className="panel-head"><Typography fontWeight={900} fontSize={20}>العملاء</Typography><Typography color="text.secondary" variant="body2">اضغط على العميل لعرض بياناته وإحصائياته</Typography></Box><PageState source={source}/><Box className="table-scroll"><Table><TableHead><TableRow>{['اسم العميل','رقم الهاتف','البريد الإلكتروني','الحالة','إضافة شكوى'].map(x=><TableCell key={x}>{x}</TableCell>)}</TableRow></TableHead><TableBody>{source.data.content.map(c=><TableRow hover className="click-row" key={c.id} tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')setSelected(c)}} onClick={()=>setSelected(c)}><TableCell>{c.name}</TableCell><TableCell>{c.phone}</TableCell><TableCell>{c.email}</TableCell><TableCell>{c.blocked?'الطلبات محظورة':'نشط'}</TableCell><TableCell><Tooltip title="إضافة شكوى"><IconButton color="primary" aria-label={'إضافة شكوى للعميل '+c.name} onClick={e=>{e.stopPropagation();setComplaintCustomer(c)}}><AddCommentRounded/></IconButton></Tooltip></TableCell></TableRow>)}{!source.data.content.length&&<TableRow><TableCell colSpan={5} align="center">لا يوجد عملاء مطابقون للبحث</TableCell></TableRow>}</TableBody></Table></Box><ServerPagination source={source} label="العملاء"/></Paper>
 {selected&&<CustomerProfile key={selected.id} customer={selected} revision={revision} onClose={()=>setSelected(null)} onAddComplaint={()=>setComplaintCustomer(selected)} onResolveComplaint={onResolveComplaint} onOpenOrder={onOpenOrder}/>}
 {complaintCustomer&&<ComplaintDialog key={complaintCustomer.id} customer={complaintCustomer} onClose={()=>setComplaintCustomer(null)} onSubmit={onAddComplaint}/>}</>
}
function CustomerProfile({customer,revision,onClose,onAddComplaint,onResolveComplaint,onOpenOrder}){
 const profile=useApiResource('/merchant/customers/'+customer.id,revision,true)
 const orders=useApiPage('/merchant/customers/'+customer.id+'/orders',{},mapOrder,revision)
 const complaints=useApiPage('/merchant/customers/'+customer.id+'/complaints',{},mapComplaint,revision)
 const p=profile.data,c=p?.customer||customer,count=p?.orderCount||0
 return <Dialog open onClose={onClose} fullWidth maxWidth="lg"><DialogTitle className="dialog-heading"><Box component="span">ملف العميل · {c.fullName||c.name}</Box><IconButton aria-label="إغلاق ملف العميل" onClick={onClose}><CloseRounded/></IconButton></DialogTitle><DialogContent><PageState source={profile}/><Box className="customer-contact"><Typography>رقم الموبايل: {c.phone}</Typography><Typography>البريد الإلكتروني: {c.email}</Typography><Typography>رقم بديل: {c.backupPhone||'غير مسجل'}</Typography><Typography sx={{gridColumn:'1 / -1',overflowWrap:'anywhere'}}>العنوان: {p?.addresses.map(formatAddress).join(' · ')||'غير محدد'}</Typography></Box><Box className="customer-stats">{[['عدد الأوردرات',p?count:'…'],['إجمالي الطلبات',p?money(p.totalSpent):'…'],['متوسط الطلب',p?money(count?Number(p.totalSpent)/count:0):'…'],['الشكاوى المفتوحة',p?.openComplaints??'…']].map(([label,value])=><Paper variant="outlined" className="mini-stat" key={label}><Typography color="text.secondary" variant="body2">{label}</Typography><Typography fontWeight={900} fontSize={22}>{value}</Typography></Paper>)}</Box><Box className="panel-head" mt={3}><Typography fontWeight={900}>شكاوى العميل</Typography><Button startIcon={<AddCommentRounded/>} onClick={onAddComplaint}>إضافة شكوى</Button></Box><PageState source={complaints}/><ComplaintsTable complaints={complaints.data.content} onResolve={onResolveComplaint}/><ServerPagination source={complaints} label="شكاوى العميل"/><Typography fontWeight={900} mt={3} mb={1}>سجل الأوردرات</Typography><PageState source={orders}/><Box className="table-scroll"><OrderTable orders={orders.data.content} onOpen={onOpenOrder}/></Box><ServerPagination source={orders} label="طلبات العميل"/></DialogContent><DialogActions><Button onClick={onClose}>إغلاق</Button></DialogActions></Dialog>
}
