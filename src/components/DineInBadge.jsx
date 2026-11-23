import React from 'react'
import {Box,Chip,Typography} from '@mui/material'
import {RestaurantRounded} from '@mui/icons-material'
export function DineInBadge({order}){
 if(order.fulfillmentType!=='DINE_IN')return null
 return <Box sx={{my:1,p:1,border:'2px solid #c2410c',borderRadius:1,bgcolor:'#fff7ed',color:'#7c2d12',breakInside:'avoid'}}><Chip icon={<RestaurantRounded/>} label="داخل المطعم — بدون تغليف" sx={{fontWeight:900,color:'inherit',bgcolor:'#ffedd5','& .MuiChip-icon':{color:'inherit'},height:'auto','& .MuiChip-label':{whiteSpace:'normal',py:.5}}}/>{order.tableNumber&&<Typography fontWeight={900} sx={{mt:.5,overflowWrap:'anywhere'}}>الترابيزة: {order.tableNumber}</Typography>}</Box>
}
