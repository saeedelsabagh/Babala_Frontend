import React from 'react'
import {IconButton,Tooltip} from '@mui/material'
import {DarkModeRounded,LightModeRounded} from '@mui/icons-material'
export function ThemeToggle({mode,onToggle}) { const label=mode==='dark'?'الوضع الفاتح':'الوضع الداكن'; return <Tooltip title={label}><IconButton aria-label={label} onClick={onToggle}>{mode==='dark'?<LightModeRounded/>:<DarkModeRounded/>}</IconButton></Tooltip> }
