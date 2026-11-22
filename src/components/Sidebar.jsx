import React from 'react'
import {Box,Drawer,List,ListItemButton,ListItemIcon,ListItemText,Typography} from '@mui/material'
import {DashboardRounded,ReceiptLongRounded,Inventory2Rounded,GroupsRounded,LocalShippingRounded,SettingsRounded,StorefrontRounded} from '@mui/icons-material'
import {Brand} from './Brand'
const icons={dashboard:DashboardRounded,orders:ReceiptLongRounded,products:Inventory2Rounded,customers:GroupsRounded,shipments:LocalShippingRounded,settings:SettingsRounded,lowStock:Inventory2Rounded}
export function Sidebar({pages,active,onNavigate,merchant,mobileOpen,onClose}){
 const content=<><Box className="sidebar-logo"><Brand/></Box><Typography className="sidebar-caption">القائمة الرئيسية</Typography><List>{pages.map(p=>{const I=icons[p.id];return <ListItemButton key={p.id} selected={active===p.id} onClick={()=>{onNavigate(p.id);onClose()}} className="sidebar-link"><ListItemIcon><I/></ListItemIcon><ListItemText primary={p.label}/></ListItemButton>})}</List><Box className="sidebar-user"><StorefrontRounded/><Box><Typography className="store-name">{merchant?.name}</Typography></Box></Box></>
 return <><Box component="aside" className="sidebar">{content}</Box><Drawer anchor="right" open={mobileOpen} onClose={onClose} PaperProps={{className:'mobile-sidebar',dir:'rtl'}}>{content}</Drawer></>
}
