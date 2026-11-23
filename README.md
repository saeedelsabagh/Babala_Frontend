# BABALA Frontend

الباك إند: [Babala_Backend](https://github.com/saeedelsabagh/Babala_Backend). إعدادات التشغيل والأسرار موضحة في [SECURITY.md](SECURITY.md).

React 18 + MUI + Vite. جميع الشاشات متصلة بباك إند BABALA عبر REST API، ولا توجد حسابات أو منتجات تجريبية يتم تحميلها تلقائياً.

## التشغيل

شغّل الباك إند أولاً من مجلد BABALA-Backend وفق README الخاص به، بعد إعداد MySQL ومتغيرات DB_URL وDB_USERNAME وDB_PASSWORD وJWT_SECRET.

ثم شغّل الواجهة:

~~~powershell
npm install
npm run dev
~~~

الواجهة تطلب /api، وVite يوجهها افتراضياً إلى http://127.0.0.1:8081. لتغيير عنوان الباك إند في التطوير:

~~~powershell
$env:BABALA_BACKEND_TARGET='http://127.0.0.1:8082'
npm run dev
~~~

إذا كانت الواجهة والـ API على origins مختلفة يمكن ضبط VITE_API_BASE_URL في .env.local، مثال: http://localhost:8081/api. يجب السماح بعنوان الواجهة في CORS_ALLOWED_ORIGINS في الباك إند. في الإنتاج وجّه /api من نفس موقع الواجهة إلى الباك إند باستخدام reverse proxy؛ Vite proxy مخصص للتطوير. يفضل استخدام نفس hostname في التطوير وتجنب خلط localhost مع 127.0.0.1.

## الاتصال والجلسات

- التسجيل يرسل البيانات الكاملة إلى /auth/register/customer أو /auth/register/merchant ثم يسجل الدخول.
- الجلسة مصدرها /auth/me، ويستخدم المتصفح HttpOnly cookie مع credentials: include.
- CSRF token يجلب من /auth/csrf قبل الكتابة، ويجدد مرة واحدة عند رفض خاص بالتوكن. لا توجد إعادة إرسال تلقائية عند تعارض version.
- كلمات المرور والجلسات والطلبات والمنتجات والإعدادات لا تحفظ في localStorage. المتصفح يحفظ فقط الوضع الداكن، الصفحة الحالية، ومعرف آخر متجر اختاره العميل.
- بيانات النسخة التجريبية القديمة في localStorage لا تقرأ ولا ترفع تلقائياً إلى قاعدة البيانات.
- عند انتهاء الجلسة تظهر شاشة الدخول؛ عند تعذر الاتصال تظهر رسالة خطأ ولا تستخدم بيانات وهمية.

## الشاشات المتصلة

التسجيل والدخول والخروج، البحث عن الشركة بالكود أو بداية الاسم، قائمة المنتجات وإنشاؤها وتعديلها والمخزون، الطلبات والشحن والاستلام والإلغاء، حالات الطلب، الشحنات، العملاء وبيانات التواصل وإحصائياتهم، الشكاوى وحلها، إعدادات المتجر، لوحة التحكم والرسم، والإشعارات وقراءتها.

القوائم تطلب page وsize وquery من السيرفر وتعرض totalElements الخاص به. لا يتم تحميل جميع السجلات لتقسيمها في المتصفح. اختيار المنتجات يحتفظ بالسلة أثناء تغيير صفحة المنتجات أو البحث. السعر النهائي وخصم المخزون يعتمدان على السيرفر؛ لا يرسل العميل أسعاراً في إنشاء الطلب.

تتحدث البيانات بعد الحفظ وعند التنقل وبزر التحديث اليدوي؛ لا يوجد تحديث دوري كل 15 ثانية. تعديل الطلب والمخزون والشكوى يرسل version. عند 409 تعرض رسالة وتحدث البيانات للمراجعة بدون إعادة التعديل تلقائياً.

صفحة المنتجات تدعم حد تنبيه اختياري لكل منتج، وصفحة «منتجات قرب النفاد» تجلب المنتجات التي تقل كميتها عن الحد من الباك بصفحات. إعدادات المتجر تدعم بيانات الدفع وتفعيل استقبال طلبات الديلفري. المكتب متجر عادي يفعّل هذا الاختيار؛ يمكن اختياره من أيقونة الديلفري بجوار الأوردر، ويستقبل الطلب وسط جدول الأوردرات بعلامة ويب صغيرة. يمكن البحث عن المكتب بالاسم أو الكود وتعديل عنوان التوصيل قبل الإرسال. جرس التاجر عداد للعرض فقط ولا يفتح قائمة أو يغيّر الصفحة.

## تنظيم الكود

- src/api/client.js: fetch والكوكيز وCSRF ورسائل الأخطاء.
- src/api/mappers.js: تحويل استجابات الباك إند إلى بيانات العرض، مع الحفاظ على null للأسعار والمخزون المخفيين.
- src/hooks/useApiPage.js: طلب الصفحات والبحث وإلغاء الطلبات القديمة والتحديث الدوري.
- src/hooks/useApiResource.js: جلب سجل أو إحصائيات.
- src/components/ServerPagination.jsx: تحكم MUI في صفحات السيرفر.
- App.jsx: الجلسة وتنقل التاجر والعمليات؛ بوابة العميل مستقلة في CustomerPortalPage.

## الاختبار

~~~powershell
npm test
npm run build
~~~

اختبار المتصفح يستخدم Playwright ويحتاج الواجهة والباك إند متصلين بقاعدة **اختبار فقط**. ينشئ شركات وعملاء ومنتجات وطلبات حقيقية في قاعدة الاختبار:

~~~powershell
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:UI_TEST_URL='http://127.0.0.1:5175'
$env:BABALA_TEST_ALLOW_WRITES='yes'
npm run test:integration
~~~

يمكن تحديد UI_TEST_URL لتغيير عنوان الواجهة. إذا لم يتوفر Chrome محلياً، شغّل npx playwright install chromium واترك CHROME_PATH غير محدد. لقطات الفحص تحفظ في qa-output وهي مستبعدة من Git.

الاختبار يغطي التسجيل، جلسة الكوكي، server pagination والبحث، السلة عبر الصفحات، إخفاء الأسعار والكميات، الشحن والاستلام، الإلغاء، شركة أخرى معزولة، تعارض تعديل من متصفحين، الشكاوى، الشحنات، المنتجات والمخزون، الإشعارات، واستمرار الجلسة والصفحة والثيم على مقاسات 320/390/768/1440.


## النشر على VPS باستخدام Docker

المستودعان بجانب بعضهما: `BABALA-Backend` و`BABALA_Frontend`. تحتاج Docker Engine وCompose plugin ودومين يشير إلى IP السيرفر. المنافذ العامة هي 80 و443 فقط؛ قاعدة البيانات والباك داخليان. Caddy يدير HTTPS، والواجهة تستخدم `/api` على نفس الدومين، والـQR يستخدم الدومين الحالي. لا تستخدم Vite dev server في الإنتاج.

```sh
git clone https://github.com/saeedelsabagh/Babala_Backend.git BABALA-Backend
git clone https://github.com/saeedelsabagh/Babala_Frontend.git BABALA_Frontend
cd BABALA_Frontend
cp deploy/.env.example .env.production
chmod 600 .env.production
# املأ SITE_DOMAIN وDB_PASSWORD وMYSQL_ROOT_PASSWORD وJWT_SECRET محلياً.
# استخدم كلمات مستقلة قوية، وJWT_SECRET عشوائياً من openssl rand -hex 32.
docker compose --env-file .env.production config --quiet
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production ps
```

`.env.production` مستبعد من Git ومن Docker build context. لا تطبع نتيجة `docker compose config` الكاملة لأنها تحتوي القيم السرية؛ استخدم `--quiet`. إعداد Gmail المشفر على ويندوز لا يُنقل: اضبط MAIL_USERNAME وMAIL_PASSWORD وMAIL_FROM على السيرفر وفعل ACCOUNT_MAIL_ENABLED إن أردت الاسترجاع.

للأدمن الأول، اتبع `BABALA-Backend/ADMIN.md`: أضف متغيرات التهيئة مؤقتاً إلى environment الخاص بخدمة backend على السيرفر، شغّل الخدمة ثم احذفها بعد إنشاء الحساب. لا توجد كلمة مرور افتراضية.

### Volumes والباكاب

- `mysql_data`: بيانات MySQL الدائمة.
- `database_backups`: آخر نسخة SQL مضغوطة على نفس السيرفر.
- `caddy_data` و`caddy_config`: شهادات HTTPS وإعدادات Caddy.
- لا تستخدم `docker compose down -v` أثناء التحديث؛ يحذف البيانات والنسخ المحلية.

خدمة backup تنشئ نسخة بعد التشغيل ثم كل 24 ساعة. تحتفظ بآخر ملف محلي، وبآخر **6 ملفات** داخل مسار R2 المخصص بعد نجاح الرفع والتحقق من البايتات. لو النسخ أو الرفع فشل لا تحذف النسخ السابقة. يُسمح بملفات إضافية محلياً مؤقتاً عند فشل R2 حتى ينجح الرفع التالي. النسخ المتاحة تبدأ من أول تشغيل؛ لا تنشئ ست نسخ متطابقة دفعة واحدة.

أنشئ bucket خاصاً على Cloudflare R2 ومفتاحاً محدوداً له بصلاحية قراءة/كتابة/حذف objects، ثم املأ في `.env.production`:

```dotenv
R2_ENABLED=true
R2_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com
R2_BUCKET=YOUR_PRIVATE_BUCKET
R2_PREFIX=babala/database
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
BACKUP_INTERVAL_SECONDS=86400
```

اجعل R2_PREFIX مختلفاً لكل بيئة. لا تُفعّل lifecycle يحذف النسخ أسرع من سياسة الاحتفاظ. الإعداد يستخدم [rclone المدعوم من Cloudflare R2](https://developers.cloudflare.com/r2/examples/rclone/).

```sh
# تطبيق إعدادات R2 بعد حفظها:
docker compose --env-file .env.production up -d backup
# نسخة يدوية إضافية (تطبق سياسة آخر 6 نسخ أيضاً):
docker compose --env-file .env.production run --rm backup once
# مراجعة نجاح آخر عملية وسجل الأخطاء:
docker compose --env-file .env.production exec backup cat /backups/last-success.txt
docker compose --env-file .env.production logs --tail=50 backup
# استخراج النسخة الأخيرة إلى مجلد مؤمّن خارج الـvolume:
mkdir -p backups-export && chmod 700 backups-export
docker compose --env-file .env.production cp backup:/backups/. ./backups-export/
```

النسخ تحتوي بيانات العملاء، لذا يبقى bucket خاصاً والملفات خارج Git. احفظ إعدادات السيرفر والأسرار في مكان آمن منفصل؛ SQL لا يحتوي `.env.production` أو شهادات HTTPS. لا يوجد تنبيه خارجي تلقائي لفشل الباكاب حالياً؛ راجع سجل الخدمة.

الاسترجاع يكون أولاً على قاعدة فارغة في بيئة اختبار: `gzip -t` ثم فك SQL واستيراده بعميل MySQL. افحص الحسابات والطلبات قبل استبدال قاعدة الإنتاج. لن تنقل هذه الإعدادات بيانات جهاز التطوير تلقائياً إلى السيرفر.

### تحديث الكود

خذ نسخة يدوية وتأكد من نجاحها، ثم حدّث المستودعين بـ`git pull --ff-only`، وبعدها `docker compose --env-file .env.production up -d --build`. Flyway يطبق الترحيلات تلقائياً؛ لا تعدل ملفات migrations المطبقة. اجتياز GitHub Actions يشمل اختبارات الواجهة وبناء صورها وصورة الباكاب وفحص سياسة الاحتفاظ، ومستودع الباك يفحص الاختبارات وMySQL وبناء صورته. لا يوجد نشر تلقائي للسيرفر.


## سيرفر عليه Nginx أو Nginx Proxy Manager ومشاريع أخرى

الطباعة التلقائية تحتاج تحديث الباك والفرونت معاً، وترحيل V12 يضيف إعداد الطباعة وجدولي الأجهزة والمهام. خذ نسخة قاعدة بيانات مؤكدة قبل التحديث. ثبّت [برنامج الطباعة](https://github.com/saeedelsabagh/print-agent-for-babala) على جهاز كل تاجر، واختار الطابعة وعرض الورق محلياً، ثم فعّل المفتاح من إعدادات المتجر.

عند استخدام Nginx على المضيف، حدّث `location /` لدومين Babala فقط بالأسطر التالية قبل `nginx -t` وإعادة التحميل؛ ملف `deploy/nginx.location.conf.example` يحتوي الإعداد كاملاً. في Nginx Proxy Manager فعّل Websockets Support لهذا الدومين.

```nginx
proxy_http_version 1.1;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
proxy_read_timeout 90s;
```

استخدم الملفين معاً في **كل** أوامر التشغيل والتحديث والنسخ الخاصة بهذا الوضع:

```sh
docker compose --env-file .env.production -f compose.yaml -f compose.nginx.yaml config --quiet
docker compose --env-file .env.production -f compose.yaml -f compose.nginx.yaml up -d --build
```

في هذا الوضع Caddy غير مفعّل ولا يحجز 80/443. `babala_network` شبكة خاصة بخدمات المشروع، والـvolumes تظل بأسماء مشروع babala. الواجهة تُنشر على `127.0.0.1:8090` فقط؛ غيّر BABALA_HTTP_PORT إذا كان المنفذ مستخدماً.

- إذا كان Nginx مثبتاً على المضيف: أضف الدومين إلى إعداد HTTPS الموجود، واستخدم location من `deploy/nginx.location.conf.example` مع المنفذ المختار. اختبر `nginx -t` قبل reload، ولا تستبدل إعدادات الدومينات الأخرى.
- إذا كان Nginx Proxy Manager داخل Docker: شبكة `babala_proxy` تحتوي الواجهة فقط من خدمات Babala. أوصل كونتينر NPM بهذه الشبكة بعد التأكد من اسمه: `docker network connect babala_proxy NPM_CONTAINER_NAME`. في Proxy Host استخدم HTTP إلى `babala-web:8080`، واربط الدومين وفعل SSL من NPM. لا توصل NPM بشبكة `babala_network` الداخلية.
- شغّل أوامر backup السابقة بإضافة `-f compose.yaml -f compose.nginx.yaml` بعد `--env-file .env.production` أيضاً.
- المنافذ 80/443 وشهاداتها تظل تحت إدارة Nginx الموجود. لا تشغّل profile باسم standalone-caddy على هذا السيرفر.
