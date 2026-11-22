import React,{useState} from 'react'
import {Box,Chip,MenuItem,Table,TableHead,TableBody,TableRow,TableCell,TextField,Typography} from '@mui/material'
const labels={open:'جديدة',in_progress:'قيد المتابعة',resolved:'تم الحل'}
export function ComplaintsTable({complaints=[],onResolve}){
 const [busy,setBusy]=useState(null)
 const update=async(c,status)=>{if(busy)return;setBusy(c.id);try{await onResolve(c,status)}finally{setBusy(null)}}
 return <Box className="table-scroll"><Table><TableHead><TableRow>{['العميل','الشكوى','التاريخ','الحالة',...(onResolve?['متابعة الشكوى']:[])].map(x=><TableCell key={x}>{x}</TableCell>)}</TableRow></TableHead><TableBody>{complaints.map(c=><TableRow key={c.id}>
  <TableCell>{c.customerName}</TableCell><TableCell sx={{minWidth:220,maxWidth:440,whiteSpace:'normal',overflowWrap:'anywhere'}}><Typography fontWeight={800}>{c.subject}</Typography><Typography variant="body2" color="text.secondary" sx={{whiteSpace:'pre-wrap'}}>{c.message}</Typography></TableCell>
  <TableCell>{new Date(c.createdAt).toLocaleDateString('ar-EG')}</TableCell><TableCell><Chip size="small" color={c.status==='resolved'?'success':c.status==='in_progress'?'info':'warning'} label={labels[c.status]||c.status}/></TableCell>
  {onResolve&&<TableCell sx={{minWidth:180}}><TextField select fullWidth size="small" label="حالة الشكوى" value={c.status} disabled={Boolean(busy)} onChange={e=>update(c,e.target.value)}>{Object.entries(labels).map(([value,label])=><MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField></TableCell>}
 </TableRow>)}{!complaints.length&&<TableRow><TableCell colSpan={onResolve?5:4} align="center" sx={{py:5}}>لا توجد شكاوى مسجلة</TableCell></TableRow>}</TableBody></Table></Box>
}
