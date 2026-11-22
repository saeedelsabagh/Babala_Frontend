import React from 'react'
import {Alert,Box,Button,Chip,Paper,Table,TableHead,TableBody,TableRow,TableCell,Typography} from '@mui/material'
import {PageState,ServerPagination} from './ServerPagination'
export function LowStockPage({source,onProducts}){
 return <Paper className="content-panel"><Box className="panel-head"><Typography fontWeight={900} fontSize={20}>منتجات قرب النفاد</Typography><Button onClick={onProducts}>إدارة المنتجات والمخزون</Button></Box>
  <Alert severity="info" sx={{mb:2}}>تظهر هنا المنتجات التي تقل كميتها عن حد التنبيه المحدد لها في صفحة المنتجات.</Alert>
  <PageState source={source}/><Box className="table-scroll"><Table><TableHead><TableRow>{['المنتج','كود المنتج','الكمية الحالية','حد التنبيه','الحالة'].map(label=><TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
   <TableBody>{source.data.content.map(product=><TableRow key={product.id}><TableCell>{product.name}</TableCell><TableCell>{product.sku||'—'}</TableCell><TableCell>{product.stock}</TableCell><TableCell>{product.lowStockThreshold}</TableCell><TableCell><Chip color="error" size="small" label={Number(product.stock)===0?'نفد المخزون':'قرب النفاد'}/></TableCell></TableRow>)}{!source.loading&&!source.data.content.length&&<TableRow><TableCell colSpan={5} align="center">لا توجد منتجات قرب النفاد</TableCell></TableRow>}</TableBody></Table></Box>
  <ServerPagination source={source} label="منتجات قرب النفاد"/>
 </Paper>
}
