# رحلة / Rihla — منصة تعلّم البرمجة بالعربي

مشروع من صفحة واحدة على GitHub Pages، وAPI على Cloudflare Worker، وداتابيز Neon Postgres.

## 1. إيه اللي شغّال فعلاً دلوقتي

- **حسابات حقيقية**: تسجيل، دخول، جلسة بـJWT، باسوردات مشفّرة PBKDF2 (100,000 دورة) في الـWorker.
- **داتابيز حقيقية**: مسارات ودروس وتقدّم ودقايق تعلّم في Neon.
- **API كامل**: قراءة المحتوى للطالب + كتابة المحتوى للأدمن + تقدّم + دقايق + مدرّس ذكي.
- **الواجهة**: النسخة الحالية (تصميم Midnight) بتستخدم نفس الـAPI. الشكل هيتعاد بناؤه على تصميم kiyoro، وطبقة البيانات (هذا المجلد) هي اللي هتتنقل زي ما هي.

## 2. الهيكل

```
index.html            شِل الصفحة: <head> + <div id="app">
src/
  tokens.css          كل لون/خط/مسافة/زاوية/ظل كـCSS variable — الملف الوحيد اللي بيتغيّر مع التصميم
  base.css            reset + تايبوغرافي + layout
  api.js              كل نداءات الـAPI + تخزين التوكن + رسائل الأخطاء بالعربي
  state.js            الجلسة، المسارات، الدروس، التقدّم، الدقايق (كلها محسوبة من السيرفر)
  router.js           راوتر hash: #/home · #/lesson/<id> · #/paths · #/admin
  ui/                 مكوّنات غبية (HTML بس): card, button, chip, field, modal, skeleton, toast, ring, bar
  screens/            شاشة لكل ملف: welcome, auth, onboarding, dashboard, paths, lesson, skills, admin
worker/worker.js      كود الـWorker (يترفع على Cloudflare)
```

**قاعدة واحدة تحكم كل حاجة:** مفيش لون ولا مقاس مكتوب جوّا أي مكوّن. كله من `tokens.css`. عشان كده تغيير الهوية البصرية = تعديل ملف واحد.

## 3. الـAPI

الأصل: `https://rihla-api.medosscf.workers.dev` — الـCORS مفتوح لأصل الموقع بس.

| المسار | مين | بيعمل إيه |
|---|---|---|
| `GET /api/health` | أي حد | حالة السيرفر وعدد المسارات/الدروس/المستخدمين |
| `POST /api/signup` | أي حد | حساب جديد → `{token, user}` |
| `POST /api/login` | أي حد | دخول → `{token, user}` |
| `GET /api/me` | الطالب | بياناته + تقدّمه + دقايقه + `totals` |
| `GET /api/paths` | الطالب | المسارات المنشورة (`?all=1` للأدمن: كلها) |
| `GET /api/paths/:id/lessons` | الطالب | دروس المسار المنشورة (`?all=1` للأدمن) |
| `GET /api/lessons/:id` | الطالب | درس واحد (للمحرر) |
| `POST /api/progress` | الطالب | `{lesson_id, step, done, score}` — آمن للتكرار، مش بيضاعف XP |
| `POST /api/minutes` | الطالب | `{minutes, mode:'add'\|'set'}` |
| `POST /api/ai/ask` | الطالب | `{lesson_id, question}` → رد المدرّس + تخزين المحادثة |
| `GET /api/ai/history` | الطالب | محادثة الطالب في درس معيّن |
| `POST /api/paths` · `PATCH/DELETE /api/paths/:id` | أدمن | إدارة المسارات |
| `POST /api/paths/:id/lessons` · `PATCH/DELETE /api/lessons/:id` | أدمن | إدارة الدروس |
| `POST /api/admin/claim` | مسجّل | بيرقّي صاحب التوكن لأدمن بمفتاح `ADMIN_KEY` |

كل عملية كتابة للمحتوى بتتسجل في جدول `audit_log`.

## 4. إضافة درس جديد

الطريقة الأسهل (بدون كود) بعد ما الداشبورد يتبني: من شاشة `/admin` → المسار → «درس جديد» → الحفظ.

من الـAPI مباشرة:

```bash
curl -X POST "$API/api/paths/python/lessons" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' \
  -d '{"slug":"functions","title":"الدوال: أول دالة في بايثون","position":4,"minutes":9,
       "body":{"steps":4,"quiz":3,"editor":"js"},"published":true}'
```

- `slug` ثابت وما يتغيّرش بعد النشر (بيتعمل عليه upsert).
- `body` أي JSON: الشاشة الجديدة هي اللي بتحدد شكله (خطوات، أسئلة، كود البداية).
- `published:false` معناها الدرس متخفي عن الطلاب وبيظهر للأدمن بس.

## 5. إضافة مسار جديد

```bash
curl -X POST "$API/api/paths" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' \
  -d '{"id":"sql","name":"SQL","subtitle":"قواعد البيانات والاستعلامات","tint":"52 211 153","position":6}'
```

`id` حروف إنجليزي صغيرة وأرقام ورموز `+ _ -` بس، وبيستخدم في المسار `/api/paths/<id>/lessons`.

## 6. المكتبات

مفيش مكتبة JS واحدة في المشروع. اللي مستخدم:

- **خطوط**: IBM Plex Sans Arabic (النص) و JetBrains Mono (الكود) من Google Fonts — تتحمّل بشكل غير معطّل للرسم.
- **CSS**: متغيّرات CSS، `color-mix`، `clamp()`، `prefers-reduced-motion`، `prefers-color-scheme`. مفيش Tailwind ولا أي فريمورك.
- **الـWorker**: Web Crypto (PBKDF2 + HMAC) و Fetch — كله من بيئة Cloudflare، صفر اعتماديات.
- **الداتابيز**: Neon Postgres عبر HTTP driver (بدون مكتبة، `fetch` مباشر على `/sql`).
- **الاختبار**: Lighthouse من Chrome المحلي للأرقام، وcurl لكل مسار في الـAPI.

## 7. الأمان

- الباسوردات: PBKDF2-SHA256، ١٠٠ ألف دورة، ملح عشوائي لكل مستخدم.
- التوكن: JWT موقّع HMAC-SHA256، صلاحية ٣٠ يوم، ومافيش بيانات حساسة جوّاه (بس `uid`).
- كل استعلام مربوط بـ`user_id` من التوكن — مفيش endpoint بياخد `user_id` من العميل.
- الأدمن بس يقدر يكتب محتوى؛ أي حد تاني بياخد 403.

## 8. التشغيل محليًا

مفيش build. أي سيرفر ستاتيك بيمشي:

```bash
python3 -m http.server 8080   # ثم افتح http://localhost:8080
```

الـAPI بيقبل أصل `https://nexora-deploy-dotcom.github.io` بس، فمحليًا هتحتاج تضيف الأصل في `ORIGIN` جوّا `worker/worker.js`.

## 4. إضافة درس أو مسار جديد (من غير كود)

1. سجّل دخول بحساب دوره `admin` أو `teacher`.
2. من الشريط السفلي افتح **المحرر** (`#/editor`).
3. اختار المسار → الدرس. هتلاقي:
   - عنوان الدرس ومدته بالدقايق.
   - بلوكات الدرس: حوار، أهداف، عنوان فرعي، تمرين كود، مثال كود، سؤال سريع، قائمة تحقق.
   - لكل بلوك: نوعه (يتغير من قائمة)، حقوله، وأزرار ↑ ↓ حذف.
   - زر **معاينة** بيرسم البلوكات بنفس شكل الدرس الحقيقي.
   - زر **احفظ التعديلات** بينفّذ `PATCH /api/lessons/:id` — التغيير يظهر للطلاب على طول لأن الشاشة بتقرأ من نفس الجدول.

### من الـAPI مباشرة
```
POST   /api/paths                       {id,name,description}
POST   /api/paths/:pathId/lessons       {title,minutes,position,body:{blocks:[...]}}
PATCH  /api/lessons/:id                 {title?,minutes?,body?,published?}
DELETE /api/lessons/:id
```
كلها محتاجة توكن حساب إداري.

### شكل البلوكات (`body.blocks`)
```json
[
  {"type":"objectives","title":"ما ستتعلمه","items":["..."]},
  {"type":"dialogue","speaker":"teacher","state":"explain","text":"..."},
  {"type":"subheading","text":"..."},
  {"type":"exercise","task":"...","instructions":["..."],"starter_code":"...","expected":"..."},
  {"type":"code_example","lang":"python","lines":["..."]},
  {"type":"inline_question","prompt":"...","choices":[{"text":"...","correct":true}]},
  {"type":"checklist","items":["..."]}
]
```

## 5. النشر

- **الواجهة**: push على `main` → GitHub Pages (المسار `/v2/`).
- **الـWorker**: مربوط بـWorkers Builds على نفس الريبو (`wrangler.toml`) — أي تعديل في `worker.js` بيتبني وينشر لوحده.
- **قبل أي نشر للواجهة**: `node scripts/bump.mjs <n>` — بيزوّد رقم النسخة على `index.html` وعلى كل استيراد نسبي، عشان كاش المتصفح ما يعلّقش نسخة قديمة.

## 6. المكتبات

مفيش أي مكتبة واجهة. HTML/CSS/JS خام + SVG مرسوم يدوي للشخصيات (٢٠ حالة لكل شخصية، مضمّنة في `src/ui/characters.js`). الخطوط من Google Fonts: IBM Plex Sans Arabic + IBM Plex Sans + JetBrains Mono.

## 7. الاختبارات

- `bash /workspace/rihla-worker/tests/api.sh` — ١٨ اختبار على الـAPI.
- سكربت حفظ نتيجة الفصل: `POST /api/chapters/:lessonId/result` (أفضل نتيجة، ماسات، عدد محاولات) و`GET /api/chapters`.
