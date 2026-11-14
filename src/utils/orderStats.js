const DAY=86400000
export function cairoToday(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
 const value=type=>parts.find(p=>p.type===type).value
 return value('year')+'-'+value('month')+'-'+value('day')
}
export function parseDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value))return null
 const key=value.slice(0,10),date=new Date(key+'T00:00:00Z')
 return Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==key?null:date
}
export function shiftDays(date,days){return new Date(date.getTime()+days*DAY)}
export function weekStart(date){return shiftDays(date,-((date.getUTCDay()+1)%7))}
export function orderStatistics(orders,view='daily',offset=0,today=cairoToday()){
 const current=parseDate(today)
 if(!current)throw new Error('Invalid current date')
 const monthly=view==='monthly'
 const start=monthly?new Date(Date.UTC(current.getUTCFullYear()+offset,0,1)):shiftDays(weekStart(current),offset*7)
 const end=monthly?new Date(Date.UTC(start.getUTCFullYear()+1,0,1)):shiftDays(start,7)
 const previousStart=monthly?new Date(Date.UTC(start.getUTCFullYear()-1,0,1)):shiftDays(start,-7)
 const buckets=Array.from({length:monthly?12:7},(_,i)=>({date:monthly?new Date(Date.UTC(start.getUTCFullYear(),i,1)):shiftDays(start,i),current:0,previous:0}))
 for(const order of orders){
  const date=parseDate(order.date);if(!date)continue
  if(date>=start&&date<end){const i=monthly?date.getUTCMonth():Math.floor((date-start)/DAY);buckets[i].current++}
  else if(date>=previousStart&&date<start){const i=monthly?date.getUTCMonth():Math.floor((date-previousStart)/DAY);buckets[i].previous++}
 }
 return {start,end,previousStart,buckets,total:buckets.reduce((n,b)=>n+b.current,0),previousTotal:buckets.reduce((n,b)=>n+b.previous,0)}
}
