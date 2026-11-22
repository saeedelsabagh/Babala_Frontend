import React from 'react'
import {Alert,Box,Button,Paper,Typography} from '@mui/material'
import {OrderTable} from './OrderTable'
import {OrderBatchActions} from './OrderBatchActions'
import {ServerPagination,PageState} from './ServerPagination'
export function OrdersPage({source,onOpenOrder,onDelivery,onlyNew,onClearFilter,deliveryOffice=false,query='',onChanged}){
 return <Paper className="content-panel"><Typography fontWeight={900} fontSize={20} mb={2}>الأوردرات</Typography>
  <OrderBatchActions query={query} deliveryOffice={deliveryOffice} onChanged={onChanged||source.refresh} disabled={source.loading||Boolean(source.error)||!source.data.totalElements}/>
  {onlyNew&&<Alert severity="info" sx={{mb:2}} action={<Button onClick={onClearFilter}>عرض كل الأوردرات</Button>}>الأوردرات الجديدة فقط</Alert>}
  <PageState source={source}/><Box className="table-scroll"><OrderTable whatsApp orders={source.data.content} onOpen={onOpenOrder} onDelivery={onDelivery} deliveryOffice={deliveryOffice}/></Box><ServerPagination source={source} label="الأوردرات"/>
 </Paper>
}
