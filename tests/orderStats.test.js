import test from 'node:test'
import assert from 'node:assert/strict'
import {cairoToday,parseDate,orderStatistics} from '../src/utils/orderStats.js'
test('uses the Cairo calendar date across midnight',()=>{assert.equal(cairoToday(new Date('2026-11-13T23:30:00Z')),'2026-11-14')})
test('daily statistics cover Saturday through Friday, including zero days',()=>{
 const data=orderStatistics([{date:'2026-11-14'},{date:'2026-11-14T12:00:00Z'},{date:'2026-11-20'},{date:'2026-11-13'},{date:'2026-11-07'},{date:'2026-11-21'},{date:'bad'}],'daily',0,'2026-11-14')
 assert.equal(data.buckets.length,7);assert.equal(data.total,3);assert.equal(data.previousTotal,2)
 assert.equal(data.buckets[0].current,2);assert.equal(data.buckets[6].current,1);assert.equal(data.buckets[1].current,0)
 assert.equal(data.buckets[0].previous,1);assert.equal(data.buckets[6].previous,1)
})
test('week navigation crosses year boundaries without shifting weekdays',()=>{
 const data=orderStatistics([{date:'2027-01-02'}],'daily',1,'2026-12-31')
 assert.equal(data.start.toISOString().slice(0,10),'2027-01-02');assert.equal(data.total,1)
 const previous=orderStatistics([],'daily',-1,'2026-01-01')
 assert.equal(previous.start.toISOString().slice(0,10),'2025-12-20')
})
test('monthly statistics show all twelve months and compare matching prior-year months',()=>{
 const data=orderStatistics([{date:'2026-01-01'},{date:'2026-12-31'},{date:'2025-12-31'},{date:'2027-01-01'}],'monthly',0,'2026-11-14')
 assert.equal(data.buckets.length,12);assert.equal(data.total,2);assert.equal(data.previousTotal,1)
 assert.equal(data.buckets[0].current,1);assert.equal(data.buckets[11].current,1);assert.equal(data.buckets[11].previous,1)
})
test('year navigation includes leap day and excludes invalid dates',()=>{
 const data=orderStatistics([{date:'2024-02-29'},{date:'2024-02-30'}],'monthly',-2,'2026-11-14')
 assert.equal(data.start.getUTCFullYear(),2024);assert.equal(data.total,1);assert.equal(data.buckets[1].current,1)
 assert.equal(parseDate('2026-02-29'),null)
})
test('empty periods retain all buckets and report zero totals',()=>{
 const data=orderStatistics([],'monthly',1,'2026-11-14');assert.equal(data.total,0);assert.equal(data.previousTotal,0);assert.equal(data.buckets.length,12)
})
