import React,{useEffect,useMemo,useState} from 'react'
import ReactDOM from 'react-dom/client'
import {CssBaseline,ThemeProvider,createTheme} from '@mui/material'
import App from './App'
import './styles.css'
function Root(){
 const [mode,setMode]=useState(()=>{try{return localStorage.getItem('babala-theme')==='dark'?'dark':'light'}catch{return 'light'}})
 useEffect(()=>{document.documentElement.dataset.theme=mode;localStorage.setItem('babala-theme',mode)},[mode])
 const theme=useMemo(()=>createTheme({direction:'rtl',typography:{fontFamily:'Cairo, sans-serif',button:{fontWeight:800,textTransform:'none'}},palette:{mode,primary:{main:mode==='dark'?'#65baff':'#0878c8'},background:{default:mode==='dark'?'#0c1725':'#f2f7fb',paper:mode==='dark'?'#142438':'#fff'}},shape:{borderRadius:16},components:{MuiTableCell:{styleOverrides:{root:{textAlign:'right'}}},MuiDialog:{defaultProps:{PaperProps:{dir:'rtl'}}},MuiButton:{defaultProps:{disableElevation:true}}}}),[mode])
 return <ThemeProvider theme={theme}><CssBaseline/><App mode={mode} onToggleTheme={()=>setMode(p=>p==='dark'?'light':'dark')}/></ThemeProvider>
}
ReactDOM.createRoot(document.getElementById('root')).render(<Root/> )
