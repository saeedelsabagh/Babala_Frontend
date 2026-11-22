import React from 'react'
import {Box,Paper,Typography,ToggleButton,ToggleButtonGroup} from '@mui/material'
import {LocalShippingRounded,InventoryRounded} from '@mui/icons-material'
import {OrderTable} from './OrderTable'
import {ServerPagination,PageState} from './ServerPagination'
export function ShipmentsPage({source,view,onViewChange,onOpenOrder,deliveryOffice=false}){
 return <Paper className="content-panel">
  <Typography fontWeight={900} fontSize={20} mb={2}>الشحنات والتسليم</Typography>
  <ToggleButtonGroup exclusive value={view} onChange={(_,value)=>{if(value)onViewChange(value)}} aria-label="تصفية الشحنات" sx={{mb:2,display:'flex',flexWrap:'wrap'}}>
   <ToggleButton value="PICKUP" sx={{gap:1,flex:1}}><InventoryRounded/>{deliveryOffice?'طلبات تم تسليمها':'جاهزة للتسليم'}</ToggleButton>
   <ToggleButton value="SHIPPING" sx={{gap:1,flex:1}}><LocalShippingRounded/>الأوردرات المشحونة</ToggleButton>
  </ToggleButtonGroup>
  <Typography color="text.secondary" variant="body2" mb={2}>{view==='PICKUP'?(deliveryOffice?'طلبات المكتب التي تم تأكيد تسليمها.':'طلبات الاستلام الجاهزة، والطلبات التي اكتمل استلامها.'):'الطلبات التي خرجت للشحن، بما فيها الطلبات المسلّمة والمكتملة.'}</Typography>
  <PageState source={source}/>
  <Box className="table-scroll"><OrderTable whatsApp deliveryOffice={deliveryOffice} orders={source.data.content} onOpen={onOpenOrder}/></Box>
  <ServerPagination source={source} label="الشحنات"/>
 </Paper>
}
