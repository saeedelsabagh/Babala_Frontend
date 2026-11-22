const {chromium}=require('playwright'),assert=require('node:assert/strict');
let browser;
(async()=>{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});const page=await browser.newPage();await page.goto('http://127.0.0.1:5175');
 const email='short-nav-'+Date.now()+'@example.test',password='A1'+require('node:crypto').randomBytes(16).toString('hex');
 const setup=await page.evaluate(async({email,password})=>{async function post(path,body){const csrf=await(await fetch('/api/auth/csrf')).json();return fetch('/api'+path,{method:'POST',headers:{'Content-Type':'application/json',[csrf.headerName]:csrf.token},body:JSON.stringify(body)})}const registered=await post('/auth/register/merchant',{businessName:'اختبار القائمة القصيرة',account:{email,password,phone:'019'+String(Date.now()).slice(-8),fullName:'Navigation Test',address:{addressName:'Home',governorate:'Cairo',city:'Cairo',street:'Test street'}}});if(registered.status!==201)return registered.status;return(await post('/auth/login',{identifier:email,password})).status},{email,password});assert.equal(setup,200);
 await page.reload();await page.getByRole('heading',{name:'إحصائيات الأوردرات'}).waitFor();
 for(const [width,height]of [[1440,409],[1366,600],[768,375],[375,409],[320,740]]){
  await page.setViewportSize({width,height});const mobile=await page.getByRole('button',{name:'فتح القائمة'}).isVisible();if(mobile)await page.getByRole('button',{name:'فتح القائمة'}).click();const nav=page.locator(mobile?'.mobile-sidebar':'.sidebar');await nav.waitFor({state:'visible'});
  assert(await nav.evaluate(element=>element.scrollHeight<=element.clientHeight+1),'Nav overflow '+width+'x'+height);
  assert(await nav.evaluate(element=>{const bounds=element.getBoundingClientRect();return [...element.querySelectorAll('.sidebar-link')].every(link=>{const rect=link.getBoundingClientRect();return rect.top>=bounds.top-1&&rect.bottom<=bounds.bottom+1})}),'A navigation link is clipped');
  if(width===1440)await page.screenshot({path:'qa-output/navigation-short.png',fullPage:true});if(mobile)await page.getByRole('button',{name:'لوحة التحكم',exact:true}).last().click();
 }
 console.log('PASS: all merchant navigation entries fit without scrolling at desktop and mobile short heights');
})().catch(error=>{console.error(error.message);process.exitCode=1}).finally(async()=>{if(browser)await browser.close()});
