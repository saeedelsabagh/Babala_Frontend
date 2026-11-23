const BASE=(import.meta.env.VITE_API_BASE_URL||'/api').replace(/\/$/,'')
let csrfPromise
const messages={
 'Choose a delivery office outside the previous delivery route':'اختار مكتباً آخر غير نفسك أو المكاتب السابقة في مسار الطلب',
 'Recovery code is invalid or expired':'الكود غير صحيح أو انتهت صلاحيته. بعد ٥ محاولات خاطئة اطلب كودًا جديدًا',
 'Shipping fee can only change before dispatch':'يمكن تعديل رسوم الشحن قبل إرساله فقط',
 'Cancel the active delivery request before editing shipping fee':'ألغِ طلب الديلفري الحالي قبل تعديل رسوم الشحن',
 'Account email is temporarily unavailable':'تعذر إرسال البريد حالياً. حاول مرة أخرى لاحقًا',
 'Password must have at least 8 characters including a letter and a number, and at most 72 UTF-8 bytes':'كلمة المرور لازم تكون ٨ خانات على الأقل وتشمل حرفًا ورقمًا، ولا تتجاوز ٧٢ بايت',
 'Current password is incorrect':'كلمة المرور الحالية غير صحيحة',
 'Password must have at least 8 characters and at most 72 UTF-8 bytes':'كلمة المرور يجب أن تكون 8 أحرف على الأقل وألا تتجاوز 72 بايت',
 'Finished orders cannot request delivery':'لا يمكن إرسال طلب ديلفري لأوردر منتهي أو ملغي',
 'Choose another merchant for delivery':'اختر مكتب ديلفري آخر غير متجرك',
 'Delivery office not available':'مكتب الديلفري غير متاح حالياً',
 'An active delivery request already exists for this order':'يوجد طلب ديلفري قائم لهذا الأوردر بالفعل',
 'Delivery request not found':'طلب الديلفري غير موجود أو غير متاح لحسابك',
 'Delivery request changed; reload it before editing':'طلب الديلفري اتعدل. حدّث البيانات وراجع الحالة',
 'Invalid delivery status transition':'لا يمكن تنفيذ هذا الإجراء على حالة طلب الديلفري الحالية',
 'Invalid login credentials':'البريد أو الموبايل أو كلمة المرور غير صحيحة',
 'Email is already registered':'البريد الإلكتروني مسجل بالفعل',
 'Email or phone is already registered':'البريد الإلكتروني أو رقم الموبايل مسجل بالفعل',
 'Order changed; reload it before editing':'الطلب اتعدل من مستخدم آخر. حدّث البيانات وحاول مرة تانية',
 'Stock changed; reload it before editing':'المخزون اتعدل. اقفل النافذة وافتحها لمراجعة الكمية الجديدة',
 'Complaint changed; reload it before editing':'الشكوى اتعدلت. حدّث البيانات قبل المحاولة',
 'Customer not found for this merchant':'لا يمكن تسجيل شكوى قبل وجود طلب للعميل عند هذا التاجر',
 'Merchant is not accepting orders':'المتجر لا يستقبل طلبات حالياً',
 'Shipping is not available':'الشحن غير متاح لدى هذا المتجر',
 'Pickup is not available':'الاستلام من المكان غير متاح لدى هذا المتجر',
 'You can only order for yourself':'يمكنك إنشاء طلبات لحسابك فقط',
 'Only new orders can be cancelled by the customer':'يمكن إلغاء الطلب قبل بدء تجهيزه فقط',
 'Product has no stock':'لا يوجد مخزون متاح لهذا المنتج',
 'Access denied':'غير مسموح لك بتنفيذ الإجراء',
 'Merchant not found':'المتجر غير موجود',
 'Invalid status transition':'لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية',
 'Data conflicts with existing records or was updated concurrently':'البيانات متكررة أو اتعدلت. حدّث الصفحة وراجع البيانات'
}
export class ApiError extends Error{
 constructor(status,data){
  const labels={lowStockThreshold:'حد تنبيه نقص المخزون',iban:'رقم IBAN',instapayAddress:'حساب إنستا باي',vodafoneCash:'رقم فودافون كاش',walletNumber:'رقم المحفظة',bankName:'اسم البنك',accountHolder:'اسم صاحب الحساب',destination:'عنوان التوصيل',deliveryMerchantId:'مكتب الديلفري',email:'البريد الإلكتروني',phone:'الموبايل',fullName:'الاسم',businessName:'اسم الشركة',password:'كلمة المرور',unitName:'الوحدة',price:'السعر',quantity:'الكمية',initialQuantity:'المخزون',street:'الشارع',city:'المدينة',governorate:'المحافظة',shippingAddress:'عنوان الشحن',shippingAddressValid:'طريقة الاستلام والعنوان',name:'اسم المنتج',items:'الأصناف'}
  const fields=Object.keys(data?.fieldErrors||{}).map(key=>labels[key.split('.').at(-1)]||'بيانات الطلب')
  const validation=fields.length?'راجع البيانات التالية: '+[...new Set(fields)].join('، '):null
  const message=validation||messages[data?.message]|| (data?.message?.startsWith('Product is unavailable: ')?'المنتج غير متاح للطلب: '+data.message.replace('Product is unavailable: ',''):data?.message?.startsWith('Insufficient stock for ')?'المخزون غير كافٍ للمنتج: '+data.message.replace('Insufficient stock for ',''):data?.message)||'تعذر تنفيذ الطلب'
  super(status===503&&data?.message==='Account email is temporarily unavailable'?message:status===502||status===503?'تعذر الاتصال بالخادم. تأكد من تشغيل الباك إند':status===429?'محاولات كثيرة، انتظر دقيقة وحاول مرة أخرى':status>=500?'حصلت مشكلة في الخادم. حاول مرة أخرى':message)
  this.status=status;this.fieldErrors=data?.fieldErrors||{}
 }
}
async function csrf(){
 // Share simultaneous token requests, then obtain a fresh token on the next write.
 // This works for both same-origin proxying and a separate API origin.
 if(!csrfPromise)csrfPromise=fetch(BASE+'/auth/csrf',{credentials:'include'}).then(async response=>{
  if(!response.ok)throw new ApiError(response.status,await response.json().catch(()=>null))
  return response.json()
 })
 const pending=csrfPromise
 try{return await pending}catch(e){if(e instanceof ApiError)throw e;throw new Error('تعذر الاتصال بالخادم. حاول مرة أخرى')}finally{if(csrfPromise===pending)csrfPromise=null}
}
export async function api(path,{method='GET',body,signal,quiet401=false,retriedCsrf=false}={}){
 const headers={Accept:'application/json'}
 if(body!==undefined)headers['Content-Type']='application/json'
 if(!['GET','HEAD','OPTIONS'].includes(method)){const token=await csrf();headers[token.headerName]=token.token}
 let response
 try{response=await fetch(BASE+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'include',signal})}
 catch(e){if(e.name==='AbortError')throw e;throw new Error('تعذر الاتصال بالخادم. تأكد أن خدمة الباك إند تعمل ثم حاول مجدداً')}
 const data=response.status===204?null:await response.json().catch(()=>null)
 if(response.status===403&&!retriedCsrf&&data?.message?.includes('CSRF')){
  csrfPromise=null
  return api(path,{method,body,signal,quiet401,retriedCsrf:true})
 }
 if(response.ok&&['/auth/login','/auth/logout'].includes(path))csrfPromise=null
 if(!response.ok){if(response.status===401&&!quiet401)window.dispatchEvent(new Event('babala:unauthorized'));throw new ApiError(response.status,data)}
 return data
}
export function query(params={}){const result=new URLSearchParams();Object.entries(params).forEach(([key,value])=>{if(value!==undefined&&value!==null)result.set(key,String(value))});return result.size?'?'+result:''}
export async function authenticate({mode,role,form,identifier}){
 if(mode==='register'){
  const address={addressName:role==='merchant'?'مقر الشركة':'العنوان الرئيسي',governorate:form.governorate.trim(),city:form.city.trim(),street:form.street.trim(),floorNumber:form.floorNumber.trim()||null,apartmentNumber:form.apartmentNumber.trim()||null,additionalDetails:form.additionalDetails.trim()||null}
  const account={email:form.email.trim(),phone:form.phone.trim(),backupPhone:form.backupPhone.trim()||null,fullName:form.name.trim(),password:form.password,address}
  await api('/auth/register/'+role,{method:'POST',body:role==='merchant'?{account,businessName:form.businessName.trim()}:account,quiet401:true})
 }
 let result
 try{result=await api('/auth/login',{method:'POST',body:{identifier:mode==='register'?form.email.trim():identifier.trim(),password:form.password},quiet401:true})}catch(error){if(mode==='register')error.accountCreated=true;throw error}
 return result.user
}
