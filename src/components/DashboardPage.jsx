import React from 'react'
import {Paper,Box,Typography,Button} from '@mui/material'
import {StatCard} from './StatCard'
import {OrderStatistics} from './OrderStatistics'
import {ComplaintsTable} from './ComplaintsTable'
import {PageState,ServerPagination} from './ServerPagination'
import {money} from '../utils/format'
export function DashboardPage({summary,complaintsSource,onNavigate,onResolveComplaint,revision}){
 const data=summary.data
 const stats=[['إجمالي الأوردرات',data?.totalOrderCount??data?.orderCount??'…','كل الحالات وطلبات الديلفري الواردة'],['إجمالي المبيعات',data?money(data.sales):'…','الطلبات غير الملغاة'],['الأوردرات الجديدة',data?.newOrders??'…','تحتاج إلى التجهيز'],['المنتجات',data?.productCount??'…','منتج مسجل'],['عدد العملاء',data?.customerCount??'…','العملاء المتعاملون مع متجرك'],['الشكاوى قيد المتابعة',data?.openComplaints??'…','جديدة وقيد المتابعة']]
 return <><PageState source={summary}/><Box className="dashboard-stats">{stats.map(([label,value,note])=><Box key={label}><StatCard label={label} value={value} note={note}/></Box>)}</Box><OrderStatistics revision={revision}/><Paper className="content-panel"><Box className="panel-head"><Box><Typography fontWeight={900} fontSize={19}>شكاوى العملاء</Typography><Typography variant="body2" color="text.secondary">تابع ملاحظات عملائك وساعدهم في حل المشكلة</Typography></Box><Button onClick={()=>onNavigate('customers')}>عرض العملاء</Button></Box><PageState source={complaintsSource}/><ComplaintsTable complaints={complaintsSource.data.content} onResolve={onResolveComplaint}/><ServerPagination source={complaintsSource} label="الشكاوى"/></Paper></>
}
