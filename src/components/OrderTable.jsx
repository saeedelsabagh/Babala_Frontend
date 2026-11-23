import {DineInBadge} from './DineInBadge'
import React from 'react'
import {Chip,IconButton,Table,TableBody,TableCell,TableHead,TableRow,Tooltip} from '@mui/material'
import {VisibilityRounded,LocalShippingRounded,LanguageRounded} from '@mui/icons-material'
import {OrderWhatsApp} from './OrderWhatsApp'
import {money,statusLabel,fulfillmentLabel,orderStatusLabel} from '../utils/format'
export function OrderTable({orders,onOpen,onDelivery,deliveryOffice=false,whatsApp=false}){
 return <Table size="small"><TableHead><TableRow>{['رقم الأوردر','العميل','التاريخ','طريقة الاستلام','الإجمالي','الحالة','التفاصيل',...(whatsApp?['واتساب']:[]),...(onDelivery?['الديلفري']:[])].map(x=><TableCell key={x}>{x}</TableCell>)}</TableRow></TableHead><TableBody>
  {orders.map(o=><TableRow hover key={o.id} className="click-row" onClick={()=>onOpen(o)}><TableCell sx={{overflowWrap:'anywhere'}}>#{o.orderNumber||o.id}{o.deliveryRequest&&<Tooltip title={'مرسل عبر الموقع من '+o.deliveryRequest.senderName}><LanguageRounded aria-label="مرسل عبر الموقع" sx={{fontSize:15,color:'primary.main',verticalAlign:'middle',mx:.5}}/></Tooltip>}</TableCell><TableCell>{o.customerName}</TableCell><TableCell>{o.date}</TableCell><TableCell>{fulfillmentLabel(o.fulfillmentType)}<DineInBadge order={o}/></TableCell><TableCell>{money(o.totalAmount)}</TableCell><TableCell><Chip size="small" label={orderStatusLabel(deliveryOffice&&o.fulfillmentType==='PICKUP'&&o.status==='READY_FOR_PICKUP'?{...o,status:'PREPARING'}:o)} color={o.status==='NEW'?'warning':o.status==='CANCELLED'?'error':'info'}/></TableCell>
   <TableCell><IconButton aria-label={'تفاصيل الطلب '+o.id} size="small"><VisibilityRounded/></IconButton></TableCell>
   {whatsApp&&<TableCell><OrderWhatsApp order={o}/></TableCell>}
   {onDelivery&&<TableCell>{o.fulfillmentType==='SHIPPING'&&!o.deliveryRequest&&<Tooltip title="اختيار مكتب ديلفري"><span><IconButton size="small" aria-label={'اختيار ديلفري للطلب '+o.id} disabled={['CANCELLED','DELIVERED','COMPLETED'].includes(o.status)} onClick={e=>{e.stopPropagation();onDelivery(o)}}><LocalShippingRounded/></IconButton></span></Tooltip>}</TableCell>}
  </TableRow>)}{!orders.length&&<TableRow><TableCell colSpan={7+(onDelivery?1:0)+(whatsApp?1:0)} align="center">لا توجد أوردرات</TableCell></TableRow>}
 </TableBody></Table>
}
