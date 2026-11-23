export const statusLabel = {NEW:'جديد',CONFIRMED:'مؤكد',PREPARING:'قيد التجهيز',READY_FOR_PICKUP:'جاهز للاستلام',SHIPPED:'تم الشحن',DELIVERED:'تم التسليم',COMPLETED:'مكتمل',CANCELLED:'ملغي'}
export const fulfillmentLabel = type => ({PICKUP:'استلام من المكان',SHIPPING:'شحن',DINE_IN:'داخل المطعم'}[type]||type)
export const orderStatusLabel = order => order.fulfillmentType==='DINE_IN'&&order.status==='READY_FOR_PICKUP'?'جاهز للتقديم':statusLabel[order.status]||order.status
export const money = n => n==null?'غير معروض': `${Number(n||0).toLocaleString('en-US')} ج.م`
export const orderTotal = order => order?.totalAmount!==undefined?order.totalAmount: (order?.items || []).reduce((s,i)=>s+i.qty*i.price,0)
