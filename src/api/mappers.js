import {statusLabel} from '../utils/format'
export const id=value=>value==null?null:String(value)
export function mapUser(user){return {...user,userId:id(user.id),id:id(user.role==='MERCHANT'?user.merchantId:user.customerId),role:user.role.toLowerCase(),code:user.merchantCode}}
export function mapMerchant(m){return {...m,id:id(m.id),name:m.businessName,code:m.merchantCode}}
export function mapProduct(p){return {...p,id:id(p.id),categoryId:id(p.categoryId),stock:p.quantity}}
export function mapCustomer(c){return {...c,id:id(c.id),directoryKey:(c.type||'CUSTOMER')+'-'+c.id,name:c.fullName}}
export function mapComplaint(c){return {...c,id:id(c.id),merchantId:id(c.merchantId),customerId:id(c.customerId),status:c.status.toLowerCase()}}
export function mapOrder(value){
 const o=value.order||value
 return {...o,id:id(o.id),merchantId:id(o.merchantId),customerId:id(o.customerId),date:o.createdAt?.slice(0,10),address:value.shippingAddress?.replace(/^Not specified, Not specified, /,'').replaceAll(' · Floor ','، الدور ').replaceAll(' · Apartment ','، الشقة '),deliveryAddress:value.deliveryAddress?.replace(/^Not specified, Not specified, /,'').replaceAll(' · Floor ','، الدور ').replaceAll(' · Apartment ','، الشقة '),customerNotes:value.customerNotes,
  items:value.items?.map(i=>({...i,id:id(i.id),productId:id(i.productId),name:i.productName,qty:Number(i.quantity),price:i.unitPrice})),subtotal:value.subtotal,discount:value.discount,shippingFee:value.shippingFee}
}
export function mapInbox(value){
 if(!value.delivery)return mapOrder(value.order)
 const d=value.delivery
 return {id:'delivery-'+d.id,orderNumber:d.orderNumber,customerName:d.customerName,phone:d.customerPhone,date:d.createdAt?.slice(0,10),fulfillmentType:'SHIPPING',status:({PENDING:'NEW',ACCEPTED:'PREPARING',COMPLETED:'DELIVERED',REJECTED:'CANCELLED',CANCELLED:'CANCELLED'}[d.status]||d.status),totalAmount:d.collectionAmount??null,deliveryRequest:d}
}
export function formatAddress(a){return a?[a.governorate,a.city,a.street,a.floorNumber&&'الدور '+a.floorNumber,a.apartmentNumber&&'الشقة '+a.apartmentNumber,a.additionalDetails].filter(Boolean).join('، '):''}
export function mapStatistics(s){return {start:new Date(s.start+'T00:00:00Z'),end:new Date(new Date(s.end+'T00:00:00Z').getTime()+86400000),total:s.total,previousTotal:s.previousTotal,buckets:s.buckets.map(b=>({date:new Date(b.label+'T00:00:00Z'),current:b.count,previous:b.previousCount}))}}

export function mapNotification(n){const titles={'New order':'طلب جديد','Order updated':'تحديث حالة طلب','Order received':'تم استلام طلبك'};return {...n,title:titles[n.title]||n.title,message:n.message.replace(/: ([A-Z_]+)$/,(_,status)=>': '+(statusLabel[status]||status))}}
