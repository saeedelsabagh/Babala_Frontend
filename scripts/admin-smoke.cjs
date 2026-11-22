const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const fixture=JSON.parse(fs.readFileSync('../audit-results/admin-browser-fixture.json','utf8').replace(/^\uFEFF/,''));
const base=process.env.UI_TEST_URL||'http://127.0.0.1:5175';
if(base!=='http://127.0.0.1:5175'||!fixture.schema.startsWith('babala_admin_ui_'))throw Error('Use isolated admin fixture only');
let browser;
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 const errors=[];
 const first=await browser.newContext(),second=await browser.newContext();
 const page=await first.newPage(),other=await second.newPage();
 for(const p of [page,other])p.on('pageerror',error=>errors.push(error.message));
 async function login(p,email,password){await p.goto(base);await p.getByRole('button',{name:'تاجر',exact:true}).click();await p.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).fill(email);await p.getByLabel(/^كلمة المرور/).fill(password);await p.getByRole('button',{name:/تسجيل الدخول.*←/}).click();await p.getByRole('button',{name:'إعدادات حسابي',exact:true}).click();await p.getByRole('heading',{name:'إعدادات حساب الأدمن'}).waitFor();}
 await login(page,fixture.email,fixture.password);await login(other,fixture.email,fixture.password);
 assert.equal(await page.getByRole('button',{name:'أدمن',exact:true}).count(),0);
 assert.equal(await page.getByLabel(/^البريد الإلكتروني \(اسم الدخول\)/).inputValue(),fixture.email);
 for(const [width,height] of [[1440,1000],[768,1024],[390,844],[375,409],[320,740]]){await page.setViewportSize({width,height});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Admin overflow at '+width);}
 fs.mkdirSync('qa-output',{recursive:true});await page.screenshot({path:'qa-output/admin-profile-mobile.png',fullPage:true});
 await page.setViewportSize({width:1440,height:1000});await page.reload();await page.getByRole('heading',{name:'إعدادات حساب الأدمن'}).waitFor();
 await page.getByLabel(/^الاسم/).fill('مدير محدث للاختبار');await page.getByLabel('كلمة المرور الحالية',{exact:false}).fill('wrong-current-password');await page.getByRole('button',{name:'حفظ بيانات الأدمن'}).click();await page.getByText('كلمة المرور الحالية غير صحيحة',{exact:true}).waitFor();
 await page.getByLabel('كلمة المرور الحالية',{exact:false}).fill(fixture.password);await page.getByRole('button',{name:'حفظ بيانات الأدمن'}).click();await page.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).waitFor();
 assert.equal(await other.evaluate(async()=> (await fetch('/api/auth/me',{credentials:'include'})).status),401);
 await login(page,fixture.email,fixture.password);assert.equal(await page.getByLabel(/^الاسم/).inputValue(),'مدير محدث للاختبار');
 const newEmail='updated-admin-ui@example.test',newPassword='A1'+require('node:crypto').randomBytes(20).toString('base64url');
 await page.getByLabel(/^البريد الإلكتروني \(اسم الدخول\)/).fill(newEmail);await page.getByLabel('رقم الموبايل (اختياري)',{exact:true}).fill('01099998888');await page.getByLabel('كلمة المرور الجديدة',{exact:true}).fill(newPassword);await page.getByLabel('تأكيد كلمة المرور الجديدة',{exact:true}).fill(newPassword);await page.getByLabel('كلمة المرور الحالية',{exact:false}).fill(fixture.password);await page.getByRole('button',{name:'حفظ بيانات الأدمن'}).click();await page.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).waitFor();
 await login(page,newEmail,newPassword);assert.equal(await page.getByLabel('رقم الموبايل (اختياري)',{exact:true}).inputValue(),'01099998888');await page.screenshot({path:'qa-output/admin-profile-desktop.png',fullPage:true});
 await page.getByRole('button',{name:'تسجيل الخروج',exact:true}).click();await page.getByRole('textbox',{name:'البريد الإلكتروني أو رقم الموبايل'}).waitFor();assert.equal((await first.cookies()).some(cookie=>cookie.name==='BABALA_TOKEN'),false);
 assert.deepEqual(errors,[]);console.log('PASS: admin role routing, responsive profile and reload, wrong password, name-only edit, email/mobile/password edits, session revocation and logout.');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(browser)await browser.close()});
