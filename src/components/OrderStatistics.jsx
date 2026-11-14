import React,{useState} from 'react'
import {Box,Button,Chip,IconButton,Paper,ToggleButton,ToggleButtonGroup,Tooltip,Typography} from '@mui/material'
import {ArrowBackRounded,ArrowForwardRounded,BarChartRounded,CalendarMonthRounded,TodayRounded} from '@mui/icons-material'
import {cairoToday,orderStatistics,shiftDays} from '../utils/orderStats'
import {mapStatistics} from '../api/mappers'
import {useApiResource} from '../hooks/useApiResource'
import {PageState} from './ServerPagination'
const number=new Intl.NumberFormat('ar-EG')
const format=(date,options)=>new Intl.DateTimeFormat('ar-EG',{...options,timeZone:'UTC'}).format(date)
export function OrderStatistics({revision}){
 const [view,setView]=useState('daily'),[offset,setOffset]=useState(0)
 const today=cairoToday(),monthly=view==='monthly'
 const source=useApiResource('/merchant/dashboard/statistics?view='+view+'&offset='+offset,revision,true)
 const data=source.data&&source.data.view===view?mapStatistics(source.data):orderStatistics([],view,offset,today)
 const currentLabel=monthly?'السنة المعروضة':'الأسبوع المعروض',previousLabel=monthly?'السنة السابقة':'الأسبوع السابق'
 const max=Math.max(1,...data.buckets.flatMap(b=>[b.current,b.previous]))
 const step=Math.max(1,Math.ceil(max/5)),axisMax=Math.ceil(max/step)*step
 const ticks=Array.from({length:axisMax/step+1},(_,i)=>i*step)
 const period=monthly?format(data.start,{year:'numeric'}):format(data.start,{day:'numeric',month:'short'})+' — '+format(shiftDays(data.end,-1),{day:'numeric',month:'short',year:'numeric'})
 const difference=data.total-data.previousTotal
 return <Paper component="section" className="content-panel order-statistics" aria-labelledby="order-statistics-title">
 <PageState source={source}/><Box className="statistics-heading"><Box className="statistics-title"><Box className="statistics-icon"><BarChartRounded/></Box><Box><Typography id="order-statistics-title" component="h2" fontWeight={900} fontSize={20}>إحصائيات الأوردرات</Typography><Typography color="text.secondary" variant="body2">عدد الطلبات ومقارنتها بالفترة السابقة</Typography></Box></Box><ToggleButtonGroup exclusive size="small" value={view} aria-label="طريقة عرض إحصائيات الأوردرات" onChange={(_,value)=>{if(value){setView(value);setOffset(0)}}}><ToggleButton value="daily" aria-label="عرض بالأيام"><TodayRounded fontSize="small"/>بالأيام</ToggleButton><ToggleButton value="monthly" aria-label="عرض بالشهور"><CalendarMonthRounded fontSize="small"/>بالشهور</ToggleButton></ToggleButtonGroup></Box>
 <Box className="statistics-controls"><Box className="period-navigation"><Tooltip title={monthly?'السنة السابقة':'الأسبوع السابق'}><IconButton aria-label={monthly?'السنة السابقة':'الأسبوع السابق'} onClick={()=>setOffset(p=>p-1)}><ArrowForwardRounded/></IconButton></Tooltip><Typography className="statistics-period" aria-live="polite">{period}</Typography><Tooltip title={monthly?'السنة القادمة':'الأسبوع القادم'}><IconButton aria-label={monthly?'السنة القادمة':'الأسبوع القادم'} onClick={()=>setOffset(p=>p+1)}><ArrowBackRounded/></IconButton></Tooltip></Box><Button size="small" onClick={()=>setOffset(0)} disabled={offset===0}>{monthly?'السنة الحالية':'الأسبوع الحالي'}</Button></Box>
 <Box className="statistics-summary"><Box><Typography variant="body2" color="text.secondary">إجمالي الأوردرات في {monthly?'السنة':'الأسبوع'}</Typography><Box className="statistics-total"><Typography component="span">{number.format(data.total)}</Typography><Typography color="text.secondary" variant="body2">أوردر</Typography></Box></Box><Chip className="statistics-comparison" size="small" label={difference===0?'نفس عدد الفترة السابقة':(difference>0?'زيادة ':'أقل بـ ')+number.format(Math.abs(difference))+' أوردر عن الفترة السابقة'}/></Box>
 <Box className="chart-legend"><Box><Box className="legend-dot current"/>{currentLabel}</Box><Box><Box className="legend-dot previous"/>{previousLabel}</Box></Box>
 <Box className="horizontal-chart" role="figure" aria-label={'عدد الأوردرات '+period}>
 {data.buckets.map((bucket,index)=>{const label=format(bucket.date,monthly?{month:'long'}:{weekday:'long'});return <Box className="chart-row" key={index}><Box className="chart-label"><Typography fontWeight={700} variant="body2">{label}</Typography>{!monthly&&<Typography variant="caption" color="text.secondary">{format(bucket.date,{day:'numeric',month:'numeric'})}</Typography>}</Box><Box className="chart-plot" role="img" aria-label={label+': '+currentLabel+' '+bucket.current+'، '+previousLabel+' '+bucket.previous}>
 <Box className="chart-grid" aria-hidden="true">{ticks.map(n=><Box key={n} sx={{left:(n/axisMax*100)+'%'}}/>)}</Box>
 {['current','previous'].map(series=><Tooltip key={series} title={label+' · '+(series==='current'?currentLabel:previousLabel)+': '+number.format(bucket[series])+' أوردر'}><Box className="bar-track"><Box className={'chart-bar '+series} sx={{width:(bucket[series]/axisMax*100)+'%',minWidth:bucket[series]?4:0}}/><Typography component="span" className="bar-value" sx={{left:'min(calc('+(bucket[series]/axisMax*100)+'% + 6px), calc(100% - 22px))'}}>{number.format(bucket[series])}</Typography></Box></Tooltip>)}
 </Box></Box>})}
 <Box className="chart-axis" aria-hidden="true"><Box/ ><Box className="chart-axis-ticks">{ticks.map(n=><Typography variant="caption" key={n} sx={{left:(n/axisMax*100)+'%'}}>{number.format(n)}</Typography>)}</Box></Box>
 </Box><Typography variant="caption" color="text.secondary" className="statistics-footnote">{monthly?'يناير إلى ديسمبر من السنة المختارة':'الأسبوع من السبت إلى الجمعة'} · تشمل الإحصائيات كل الأوردرات المسجلة للفترة</Typography>
 </Paper>
}
