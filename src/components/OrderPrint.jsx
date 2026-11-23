import {DineInBadge} from './DineInBadge'
import React from 'react'
import {createPortal} from 'react-dom'
import {Box,Typography,Table,TableHead,TableBody,TableRow,TableCell} from '@mui/material'
import {money,statusLabel,fulfillmentLabel,orderStatusLabel} from '../utils/format'

export function OrderPrint({order,embedded=false}){
 const receipt=<Box className={embedded?'order-print-page':'order-print-root'} dir="rtl">
  <Typography component="h1" fontSize={24} fontWeight={900}>babala — أوردر #{order.orderNumber||order.id}</Typography>
  <Typography>العميل: {order.customerName}</Typography>
  <Typography>رقم الهاتف: {order.phone||'—'}</Typography>
  <Typography>التاريخ: {order.date}</Typography>
  <DineInBadge order={order}/><Typography>طريقة الاستلام: {fulfillmentLabel(order.fulfillmentType)}</Typography>
  <Typography>الحالة: {orderStatusLabel(order)}</Typography>
  {order.address&&<Typography sx={{whiteSpace:'pre-wrap'}}>عنوان الشحن: {order.address}</Typography>}
  <Table sx={{my:3}}><TableHead><TableRow>{['الصنف','الكمية','سعر الوحدة','الإجمالي'].map(label=><TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
   <TableBody>{order.items?.map(item=><TableRow key={item.id}><TableCell>{item.name}</TableCell><TableCell>{item.qty}</TableCell><TableCell>{money(item.price)}</TableCell><TableCell>{money(item.lineTotal)}</TableCell></TableRow>)}</TableBody>
  </Table>
  {order.discount!=null&&Number(order.discount)>0&&<Typography>الخصم: {money(order.discount)}</Typography>}
  {order.subtotal!=null&&<Typography>قيمة الأصناف: {money(order.subtotal)}</Typography>}{order.fulfillmentType==='SHIPPING'&&order.shippingFee!=null&&<Typography>رسوم الشحن: {money(order.shippingFee)}</Typography>}<Typography fontWeight={900}>الإجمالي: {money(order.totalAmount)}</Typography>
  {order.customerNotes&&<Typography sx={{mt:2,whiteSpace:'pre-wrap'}}>ملاحظات العميل: {order.customerNotes}</Typography>}
 </Box>
 return embedded?receipt:createPortal(receipt,document.body)
}
