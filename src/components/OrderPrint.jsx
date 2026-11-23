import {DineInBadge} from './DineInBadge'
import React from 'react'
import {createPortal} from 'react-dom'
import {Box,Typography,Table,TableHead,TableBody,TableRow,TableCell} from '@mui/material'
import {money,statusLabel,fulfillmentLabel,orderStatusLabel} from '../utils/format'

export function OrderPrint({order,embedded=false}){
 const receipt=<Box className={(embedded?'order-print-page':'order-print-root')+' thermal-receipt'} dir="rtl">
  <Typography component="h1" fontSize={17} fontWeight={900}>babala — أوردر #{order.orderNumber||order.id}</Typography>
  <Typography>العميل: {order.customerName}</Typography>
  <Typography>رقم الهاتف: {order.phone||'—'}</Typography>
  <Typography>التاريخ: {order.date}</Typography>
  <DineInBadge order={order}/><Typography>طريقة الاستلام: {fulfillmentLabel(order.fulfillmentType)}</Typography>
  <Typography>الحالة: {orderStatusLabel(order)}</Typography>
  {order.address&&<Typography sx={{whiteSpace:'pre-wrap'}}>عنوان الشحن: {order.address}</Typography>}
  <Box sx={{my:1,borderBlock:'1px dashed #111'}}>{order.items?.map(item=><Box key={item.id} sx={{py:1,breakInside:'avoid'}}><Typography fontWeight={800}>{item.name}</Typography><Typography>{item.qty} × {money(item.price)} = {money(item.lineTotal)}</Typography></Box>)}</Box>
  {order.discount!=null&&Number(order.discount)>0&&<Typography>الخصم: {money(order.discount)}</Typography>}
  {order.subtotal!=null&&<Typography>قيمة الأصناف: {money(order.subtotal)}</Typography>}{order.fulfillmentType==='SHIPPING'&&order.shippingFee!=null&&<Typography>رسوم الشحن: {money(order.shippingFee)}</Typography>}<Typography fontWeight={900}>الإجمالي: {money(order.totalAmount)}</Typography>
  {order.customerNotes&&<Typography sx={{mt:2,whiteSpace:'pre-wrap'}}>ملاحظات العميل: {order.customerNotes}</Typography>}
 </Box>
 return embedded?receipt:createPortal(receipt,document.body)
}
