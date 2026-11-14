const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');const fs=require('node:fs');let browser;const debugPages=[];
const BASE=process.env.UI_TEST_URL||'http://127.0.0.1:5173';
if(process.env.BABALA_TEST_ALLOW_WRITES!=='yes'||!['localhost','127.0.0.1'].includes(new URL(BASE).hostname))throw new Error('Use an isolated local test database and set BABALA_TEST_ALLOW_WRITES=yes');
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 const errors=[],requests=[];const run=String(Date.now()).slice(-8),password=require('node:crypto').randomBytes(18).toString('base64url');
 async function actor(){const context=await browser.newContext({viewport:{width:1440,height:1000}});const page=await context.newPage();debugPages.push(page);page.on('response',async r=>{if(r.status()>=400&&!r.url().endsWith('/auth/me'))console.log('HTTP',r.status(),new URL(r.url()).pathname,await r.text().catch(()=>''))});page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/'))requests.push({url:r.url(),method:r.method(),body:r.postDataJSON?.()})});return {context,page}}
 async function register(page,role,email,phone,name,business,interruptLogin=false){
  await page.goto(BASE);await page.getByRole('button',{name:role==='merchant'?'تاجر':'عميل',exact:true}).click();await page.getByRole('button',{name:'إنشاء حساب',exact:true}).click();
  await page.getByLabel(/^الاسم الكامل/).fill(name);if(role==='merchant')await page.getByLabel('اسم الشركة / المتجر').fill(business);
  await page.getByLabel('البريد الإلكتروني',{exact:false}).fill(email);await page.getByLabel('رقم الموبايل',{exact:false}).fill(phone);
  await page.getByLabel('رقم بديل للتواصل').fill('015'+run);await page.getByLabel('المحافظة').fill('القاهرة');await page.getByLabel('المدينة / المنطقة').fill('مدينة نصر');await page.getByLabel('الشارع ورقم المبنى').fill('شارع الاختبار مبنى ٢');
  if(interruptLogin)await page.route('**/api/auth/login',route=>route.abort('failed'),{times:1});
  await page.getByLabel(/^كلمة المرور/).fill(password);await page.getByLabel('تأكيد كلمة المرور').fill(password);await page.getByRole('button',{name:/إنشاء الحساب.*←/}).click();
  if(interruptLogin){
   await page.getByRole('alert').filter({hasText:'تم إنشاء الحساب'}).waitFor();
   assert.equal(await page.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).inputValue(),email);
   await page.getByRole('button',{name:/تسجيل الدخول.*←/}).click();
  }
  if(role==='merchant')await page.getByRole('heading',{name:'إحصائيات الأوردرات'}).waitFor();else await page.getByText('بوابة العميل',{exact:true}).waitFor();
 }
 async function call(page,path,method='GET',body){return page.evaluate(async({path,method,body})=>{const token=await fetch('/api/auth/csrf',{credentials:'include'}).then(r=>r.json());const r=await fetch('/api'+path,{method,credentials:'include',headers:{'Content-Type':'application/json',[token.headerName]:token.token},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:r.status===204?null:await r.json()}},{path,method,body})}
 async function nav(page,name){if(await page.getByRole('button',{name:'فتح القائمة'}).isVisible()){await page.getByRole('button',{name:'فتح القائمة'}).click();await page.getByRole('button',{name,exact:true}).last().click()}else await page.getByRole('button',{name,exact:true}).click()}
 const merchant=await actor(),customer=await actor(),viewer=await actor(),other=await actor();
 const ownerEmail='owner-'+run+'@example.test',customerEmail='customer-'+run+'@example.test',productName='منتج أساسي '+run;
 await merchant.page.setViewportSize({width:375,height:409});
 await register(merchant.page,'merchant',ownerEmail,'010'+run,'صاحب حساب الاختبار','شركة الربط '+run,true);
 assert(await merchant.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'registration overflows narrow viewport');
 await merchant.page.setViewportSize({width:1440,height:1000});
 const me=(await call(merchant.page,'/auth/me')).data;const merchantId=me.merchantId,code=me.merchantCode;
 assert(merchantId&&code.startsWith('BABA-'));assert((await merchant.context.cookies()).find(c=>c.name==='BABALA_TOKEN').httpOnly);
 await nav(merchant.page,'المنتجات والأصناف');await merchant.page.getByRole('button',{name:'إضافة منتج',exact:true}).click();
 await merchant.page.getByLabel('اسم المنتج').fill(productName);await merchant.page.getByLabel('كود المنتج').fill('BASE-'+run);await merchant.page.getByLabel('السعر',{exact:false}).fill('25');await merchant.page.getByLabel('الكمية بالمخزون').fill('20');await merchant.page.getByRole('button',{name:'حفظ المنتج',exact:true}).click();await merchant.page.getByRole('dialog').waitFor({state:'hidden'});await merchant.page.getByRole('cell',{name:productName,exact:true}).waitFor();
 for(let i=1;i<=11;i++){const result=await call(merchant.page,'/merchant/products','POST',{name:'منتج إضافي '+String(i).padStart(2,'0')+' '+run,sku:'EXTRA-'+run+'-'+i,unitName:'قطعة',price:5+i,initialQuantity:20});assert.equal(result.status,201)}
 const productReload=merchant.page.waitForResponse(r=>r.url().includes('/products?')&&r.request().method()==='GET'&&r.status()===200);await merchant.page.getByRole('button',{name:'تحديث البيانات'}).click();await productReload;
 console.log('Registered merchant and created 12 real products');
 await merchant.page.getByRole('button',{name:'إضافة منتج',exact:true}).click();
 await merchant.page.getByLabel('اسم المنتج').fill('Network failure fixture');await merchant.page.getByLabel('السعر',{exact:false}).fill('5');
 await merchant.page.route('**/api/merchant/products',route=>route.abort('failed'),{times:1});
 await merchant.page.getByRole('button',{name:'حفظ المنتج',exact:true}).click();
 await merchant.page.getByRole('dialog').getByRole('alert').waitFor();
 assert.equal(await merchant.page.getByLabel('اسم المنتج').inputValue(),'Network failure fixture');
 await merchant.page.getByRole('dialog').getByRole('button',{name:'إلغاء',exact:true}).click();await merchant.page.getByRole('dialog').waitFor({state:'hidden'});
 await merchant.page.locator('[aria-label="صفحات المنتجات"]').getByRole('button',{name:'الصفحة التالية'}).click();await merchant.page.getByRole('cell',{name:productName,exact:true}).waitFor();
 assert(requests.some(r=>r.url.includes('page=1')&&r.url.includes('/products')));
 const searchResponse=merchant.page.waitForResponse(r=>r.url().includes('query=BASE-')&&r.status()===200);await merchant.page.getByRole('textbox',{name:'بحث في الصفحة'}).fill('BASE-'+run);await searchResponse;await merchant.page.getByRole('cell',{name:productName,exact:true}).waitFor();
 await nav(merchant.page,'إعدادات المتجر');assert.equal(await merchant.page.getByRole('textbox',{name:'كود التاجر',exact:true}).inputValue(),code);
 await merchant.page.getByRole('checkbox',{name:'إظهار أسعار المنتجات'}).uncheck();await merchant.page.getByRole('checkbox',{name:'إظهار الكميات المتاحة'}).uncheck();
 const saveSettings=merchant.page.waitForResponse(r=>r.url().endsWith('/merchant/settings')&&r.request().method()==='PUT'&&r.status()===200);await merchant.page.getByRole('button',{name:'حفظ الإعدادات'}).click();await saveSettings;
 await register(customer.page,'customer',customerEmail,'011'+run,'عميل الربط '+run);
 await customer.page.getByRole('textbox',{name:'البحث عن تاجر'}).fill(code);await customer.page.getByRole('button',{name:'شركة الربط '+run+' — '+code,exact:true}).click();await customer.page.getByRole('button',{name:'طلب جديد',exact:true}).click();
 await customer.page.getByRole('spinbutton',{name:'كمية منتج إضافي 11 '+run}).fill('1');assert.equal(await customer.page.locator('.product-price').count(),0);assert.equal(await customer.page.locator('.product-choice .MuiChip-root').count(),0);
 await customer.page.locator('[aria-label="صفحات منتجات الطلب"]').getByRole('button',{name:'الصفحة التالية'}).click();await customer.page.getByRole('spinbutton',{name:'كمية '+productName}).fill('2');
 assert.equal(await customer.page.locator('.product-choice.is-picked').count(),1);await customer.page.getByRole('textbox',{name:'البحث عن منتج'}).fill('BASE-'+run);await customer.page.getByRole('spinbutton',{name:'كمية '+productName}).waitFor();
 await customer.page.getByRole('radio',{name:'شحن',exact:true}).check();await customer.page.getByLabel('عنوان الشحن').fill('');await customer.page.getByRole('button',{name:'إرسال الطلب',exact:true}).click();await customer.page.getByText('عنوان الشحن مطلوب',{exact:true}).waitFor();
 await customer.page.getByLabel('عنوان الشحن').fill('القاهرة، عنوان شحن اختبار الربط');const createResponse=customer.page.waitForResponse(r=>r.url().endsWith('/customer/orders')&&r.request().method()==='POST');await customer.page.getByRole('button',{name:'إرسال الطلب',exact:true}).click();const created=await(await createResponse).json();assert(created.order?.id,JSON.stringify(created));const orderId=created.order.id;await customer.page.getByRole('dialog').waitFor({state:'hidden'});
 assert.equal(created.items.length,2);assert.equal(created.order.totalAmount,null);assert.equal(requests.filter(r=>r.method==='POST'&&r.url.endsWith('/customer/orders')).at(-1).body.items[0].price,undefined);
 await nav(merchant.page,'الأوردرات');await merchant.page.getByRole('cell',{name:'عميل الربط '+run,exact:true}).waitFor();await merchant.page.getByRole('cell',{name:'عميل الربط '+run,exact:true}).click();await merchant.page.getByRole('dialog').getByText('عنوان الشحن: القاهرة، عنوان شحن اختبار الربط',{exact:true}).waitFor();
 const order=(await call(merchant.page,'/orders/'+orderId)).data;assert.equal(Number(order.order.totalAmount),66);
 assert.equal(await merchant.page.locator('.store-code').count(),0);
 await merchant.page.evaluate(()=>{window.print=()=>{window.__printedOrder=true}});
 await merchant.page.getByRole('button',{name:'طباعة الأوردر',exact:true}).click();assert(await merchant.page.evaluate(()=>window.__printedOrder));
 fs.mkdirSync('qa-output',{recursive:true});await merchant.page.emulateMedia({media:'print'});
 await merchant.page.locator('.order-print-root').waitFor({state:'visible'});assert((await merchant.page.locator('.order-print-root').innerText()).includes(productName));
 assert.equal(await merchant.page.locator('#root').isVisible(),false);
 await merchant.page.pdf({path:'qa-output/order-print.pdf',format:'A4'});await merchant.page.screenshot({path:'qa-output/order-print.png',fullPage:true});await merchant.page.emulateMedia({media:'screen'});
 await viewer.page.goto(BASE);await viewer.page.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).fill(ownerEmail);await viewer.page.getByLabel(/^كلمة المرور/).fill(password);await viewer.page.getByRole('button',{name:/تسجيل الدخول.*←/}).click();await viewer.page.getByRole('heading',{name:'إحصائيات الأوردرات'}).waitFor();await nav(viewer.page,'الأوردرات');await viewer.page.getByRole('cell',{name:'عميل الربط '+run,exact:true}).click();await viewer.page.getByLabel('حالة الأوردر').waitFor();
 const preparing=merchant.page.waitForResponse(r=>r.url().endsWith('/status')&&r.request().method()==='PATCH'&&[200,409].includes(r.status()));await merchant.page.getByLabel('حالة الأوردر').click();await merchant.page.getByRole('option',{name:'قيد التجهيز',exact:true}).click();assert.equal((await preparing).status(),200);
 const conflict=viewer.page.waitForResponse(r=>r.url().endsWith('/status')&&r.request().method()==='PATCH');await viewer.page.getByLabel('حالة الأوردر').click();await viewer.page.getByRole('option',{name:'مؤكد',exact:true}).click();assert.equal((await conflict).status(),409);await viewer.page.getByText('الطلب اتعدل من مستخدم آخر. حدّث البيانات وحاول مرة تانية',{exact:true}).waitFor();
 const shipped=merchant.page.waitForResponse(r=>r.url().endsWith('/status')&&r.request().method()==='PATCH'&&r.status()===200);await merchant.page.getByLabel('حالة الأوردر').click();await merchant.page.getByRole('option',{name:'تم الشحن',exact:true}).click();await shipped;
 await merchant.page.getByRole('button',{name:'إغلاق',exact:true}).click();await nav(merchant.page,'الشحنات');await merchant.page.getByRole('cell',{name:'عميل الربط '+run,exact:true}).waitFor();
 await merchant.page.getByRole('button',{name:'جاهزة للتسليم',exact:true}).click();await merchant.page.getByText('لا توجد أوردرات',{exact:true}).waitFor();
 await merchant.page.getByRole('button',{name:'الأوردرات المشحونة',exact:true}).click();await merchant.page.getByRole('cell',{name:'عميل الربط '+run,exact:true}).waitFor();
 await nav(merchant.page,'الأوردرات');await merchant.page.getByText('لا توجد أوردرات',{exact:true}).waitFor();
 console.log('Cross-context order, shipment, and stale-version conflict verified');
 await nav(merchant.page,'المنتجات والأصناف');await merchant.page.getByRole('textbox',{name:'بحث في الصفحة'}).fill('BASE-'+run);await merchant.page.getByRole('cell',{name:productName,exact:true}).waitFor();await merchant.page.getByRole('cell',{name:'18',exact:true}).waitFor();
 await customer.page.getByRole('button',{name:'إضافة شكوى',exact:true}).click();await customer.page.getByLabel('عنوان الشكوى').fill('شكوى ربط حقيقية '+run);await customer.page.getByLabel('تفاصيل الشكوى').fill('طلب متابعة من قاعدة البيانات');await customer.page.getByRole('button',{name:'حفظ الشكوى',exact:true}).click();await customer.page.getByRole('dialog').waitFor({state:'hidden'});
 await nav(merchant.page,'العملاء');await merchant.page.getByRole('cell',{name:'عميل الربط '+run,exact:true}).click();await merchant.page.getByText('البريد الإلكتروني: '+customerEmail,{exact:true}).waitFor();await merchant.page.getByText('شكوى ربط حقيقية '+run,{exact:true}).waitFor();await merchant.page.getByRole('button',{name:'تم الحل',exact:true}).click();await merchant.page.getByRole('button',{name:'إغلاق ملف العميل'}).click();
 await nav(merchant.page,'لوحة التحكم');await merchant.page.getByText('شكوى ربط حقيقية '+run,{exact:true}).waitFor();await merchant.page.getByRole('button',{name:'عرض بالشهور'}).click();await merchant.page.locator('.chart-row').nth(11).waitFor();
 await register(other.page,'merchant','other-'+run+'@example.test','012'+run,'شركة أخرى','شركة معزولة '+run);assert.equal((await call(other.page,'/orders/'+orderId)).status,404);await nav(other.page,'الأوردرات');await other.page.getByText('لا توجد أوردرات',{exact:true}).waitFor();
 fs.mkdirSync('qa-output',{recursive:true});
 for(const [width,height] of [[1440,1000],[768,1024],[390,844],[375,409],[320,740]]){await merchant.page.setViewportSize({width,height});for(const name of ['لوحة التحكم','الأوردرات','المنتجات والأصناف','العملاء','الشحنات','إعدادات المتجر']){await nav(merchant.page,name);assert(await merchant.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflows '+width)}await merchant.page.screenshot({path:'qa-output/connected-settings-'+width+'.png',fullPage:true,animations:'disabled'})}
 await merchant.page.reload();await merchant.page.getByText('عرض المنتجات للعملاء',{exact:true}).waitFor();await merchant.page.getByRole('button',{name:'الوضع الداكن'}).click();await merchant.page.reload();assert.equal(await merchant.page.locator('html').getAttribute('data-theme'),'dark');
 await customer.page.reload();await customer.page.getByRole('cell',{name:'#'+created.order.orderNumber,exact:true}).waitFor();
 assert.equal(await merchant.page.evaluate(()=>localStorage.getItem('baba-session')),null);assert.equal(await customer.page.evaluate(()=>localStorage.getItem('baba-frontend-demo-v1')),null);
 await customer.page.setViewportSize({width:390,height:844});await customer.page.getByRole('button',{name:'تحديث البيانات'}).click();await customer.page.getByText('تم الحل',{exact:true}).waitFor();
 await customer.page.getByRole('button',{name:'طلب جديد',exact:true}).click();await customer.page.getByRole('spinbutton',{name:'كمية منتج إضافي 11 '+run}).fill('1');await customer.page.getByRole('radio',{name:'استلام من المكان',exact:true}).check();
 const pickupResponse=customer.page.waitForResponse(r=>r.url().endsWith('/customer/orders')&&r.request().method()==='POST'&&r.status()===201);await customer.page.getByRole('button',{name:'إرسال الطلب',exact:true}).click();const pickup=await(await pickupResponse).json();assert.equal(pickup.order.fulfillmentType,'PICKUP');assert.equal(pickup.shippingAddress,null);await customer.page.getByRole('dialog').waitFor({state:'hidden'});
 await customer.page.getByRole('cell',{name:'#'+pickup.order.orderNumber,exact:true}).click();await customer.page.getByRole('button',{name:'إلغاء الطلب',exact:true}).click();await customer.page.getByRole('dialog').getByText('ملغي',{exact:true}).waitFor();await customer.page.getByRole('button',{name:'إغلاق',exact:true}).click();
 await customer.page.getByRole('button',{name:'طلب جديد',exact:true}).click();await customer.page.mouse.click(3,3);await customer.page.getByRole('dialog').waitFor({state:'hidden'});
 await merchant.page.getByRole('checkbox',{name:'إظهار أسعار المنتجات'}).check();await merchant.page.getByRole('checkbox',{name:'إظهار الكميات المتاحة'}).check();const visibleSettings=merchant.page.waitForResponse(r=>r.url().endsWith('/merchant/settings')&&r.request().method()==='PUT'&&r.status()===200);await merchant.page.getByRole('button',{name:'حفظ الإعدادات'}).click();await visibleSettings;
 const customerSettings=customer.page.waitForResponse(r=>r.url().endsWith('/settings')&&r.status()===200);await customer.page.getByRole('button',{name:'تحديث البيانات'}).click();await customerSettings;await customer.page.getByRole('button',{name:'طلب جديد',exact:true}).click();await customer.page.locator('.product-price').first().waitFor();await customer.page.screenshot({path:'qa-output/connected-order-mobile.png',fullPage:false,animations:'disabled'});await customer.page.getByRole('button',{name:'إغلاق إنشاء الطلب'}).click();
 await nav(merchant.page,'المنتجات والأصناف');await merchant.page.getByRole('textbox',{name:'بحث في الصفحة'}).fill('BASE-'+run);await merchant.page.getByRole('button',{name:'تعديل المنتج '+productName,exact:true}).click();await merchant.page.getByLabel('السعر').fill('30');await merchant.page.getByRole('button',{name:'حفظ المنتج',exact:true}).click();await merchant.page.getByRole('dialog').waitFor({state:'hidden'});
 await merchant.page.getByRole('button',{name:'تعديل مخزون '+productName,exact:true}).click();await merchant.page.getByLabel('الكمية الجديدة').fill('23');await merchant.page.getByRole('button',{name:'حفظ المخزون',exact:true}).click();await merchant.page.getByRole('dialog').waitFor({state:'hidden'});await merchant.page.getByRole('cell',{name:'23',exact:true}).waitFor();
 const oldOrder=(await call(merchant.page,'/orders/'+orderId)).data;assert.equal(Number(oldOrder.items.find(i=>i.productName===productName).unitPrice),25);
 const unreadBefore=(await call(merchant.page,'/notifications/unread-count')).data.count;await merchant.page.getByRole('button',{name:'الإشعارات'}).click();await merchant.page.getByRole('menuitem').first().click();await merchant.page.getByRole('dialog').waitFor();const unreadAfter=(await call(merchant.page,'/notifications/unread-count')).data.count;assert.equal(unreadAfter,unreadBefore-1);await merchant.page.getByRole('button',{name:'إغلاق',exact:true}).click();
 const baseProduct=(await call(merchant.page,'/merchants/'+merchantId+'/products?query=BASE-'+run)).data.content[0];
 assert.equal((await call(merchant.page,'/merchant/products/'+baseProduct.id,'PUT',{name:baseProduct.name,sku:baseProduct.sku,unitName:baseProduct.unitName,price:baseProduct.price,available:false})).status,200);
 await customer.page.getByRole('button',{name:'طلب جديد',exact:true}).click();await customer.page.getByRole('textbox',{name:'البحث عن منتج'}).fill('BASE-'+run);
 await customer.page.locator('.product-choice.is-unavailable').waitFor();assert(await customer.page.getByRole('spinbutton',{name:'كمية '+productName}).isDisabled());
 await customer.page.getByText('غير متاح للطلب',{exact:true}).waitFor();await customer.page.screenshot({path:'qa-output/unavailable-product.png',fullPage:false});
 assert.equal((await call(customer.page,'/customer/orders','POST',{merchantId,fulfillmentType:'PICKUP',items:[{productId:baseProduct.id,quantity:1}]})).status,400);
 await customer.page.getByRole('button',{name:'إغلاق إنشاء الطلب'}).click();
 await merchant.page.getByRole('button',{name:'تسجيل الخروج'}).click();await merchant.page.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).waitFor();assert.equal((await merchant.context.cookies()).some(c=>c.name==='BABALA_TOKEN'),false);
 assert.deepEqual(errors,[]);console.log('PASS: real registration/login cookies, server pagination/search, cross-page order cart, shipping validation, hidden prices/stock, persisted order, concurrent version conflict, customer profile, complaints, tenant isolation, four responsive widths, session/page/theme reload.');
})().catch(async e=>{console.error(e);for(const page of debugPages){console.log('ALERTS',await page.getByRole('alert').allTextContents().catch(()=>[]));console.log('INVALID',await page.locator('input:invalid').evaluateAll(els=>els.map(e=>({label:e.getAttribute('id'),message:e.validationMessage,value:e.type==='password'?'hidden':e.value}))).catch(()=>[]))}process.exitCode=1}).finally(async()=>{if(browser)await browser.close()});
