import React from 'react'
import {AppBar,Toolbar,Box,Typography,TextField,InputAdornment,IconButton} from '@mui/material'
import {SearchRounded,MenuRounded} from '@mui/icons-material'
import {Brand} from './Brand'
export function Topbar({title,searchValue,onSearchChange,actions,onMenu}){
 return <AppBar position="fixed" elevation={0} className="topbar"><Toolbar className="topbar-toolbar">
 <IconButton className="mobile-menu" aria-label="فتح القائمة" onClick={onMenu}><MenuRounded/></IconButton><Brand/>
 <Box className="topbar-heading"><Typography fontWeight={900}>{title}</Typography><Typography variant="caption">منصة إدارة التجارة والطلبات</Typography></Box>
 <Box className="topbar-right">{onSearchChange&&<TextField size="small" placeholder="بحث..." inputProps={{'aria-label':'بحث في الصفحة'}} value={searchValue} onChange={e=>onSearchChange(e.target.value)} InputProps={{startAdornment:<InputAdornment position="start"><SearchRounded/></InputAdornment>}}/>}{actions}</Box>
 </Toolbar></AppBar>
}
