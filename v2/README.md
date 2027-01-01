# رحلة / Rihla — منصة تعلّم البرمجة بالعربي

واجهة ثابتة على GitHub Pages + API على Cloudflare Worker + داتابيز Neon Postgres. عربي بالكامل (RTL) مع المصطلحات التقنية بالإنجليزي، وموبايل أولًا.

- النسخة الجديدة: `https://nexora-deploy-dotcom.github.io/rihla/v2/index.html`
- النسخة القديمة (تصميم Midnight) لسه على المسار الأصلي `https://nexora-deploy-dotcom.github.io/rihla/` لحد ما صاحب المشروع يوافق على الجديدة.
- الـAPI: `https://rihla-api.medosscf.workers.dev`

---

## 1. إيه اللي شغّال فعلاً

- **حسابات حقيقية**: تسجيل، دخول، جلسة JWT، باسوردات PBKDF2 (١٠٠ ألف دورة) جوّا الـWorker.
- **داتابيز حقيقية**: مسارات، دروس، بلوكات الدرس، تقدّم الطالب، دقايق التعلّم، نتائج الفصول، ومحادثات المدرّس الذكي — كلها في Neon.
- **مدرّس ذكي**: كل درس فيه بانل «مدرّسك رفيق» بيجاوب من Cloudflare Workers AI (موديل `llama-3.3-70b-instruct-fp8-fast`)، والمحادثة محفوظة لكل درس. البرومبت بيخلي الكود إنجليزي في بلوك منفصل والشرح عربي.
- **محرر دروس من غير كود**: تعديل العنوان والمدة وبلوكات أي درس من المتصفح، بحفظ آمن.
- **أرقام حقيقية**: كل رقم في الشاشات محسوب من السيرفر — مفيش أرقام مكتوبة في الواجهة.

## 2. الهيكل

```
v2/
  index.html            شِل الصفحة: <head> فيه CSS مضمّن + <div id="app"> فيه هيكل الترحيب الثابت
  assets/characters/
    boy.svg             صورة الشخصية (الولد) — تبديلها من مكان واحد (شوف §7)
  src/
    tokens.css          كل لون/خط/مسافة/زاوية/ظل كـCSS variable — الملف الوحيد اللي بيتغيّر مع الهوية
    base.css            reset + تايبوغرافي + layout + مكوّنات الشِل
    api.js              كل نداءات الـAPI + تخزين التوكن + رسائل الأخطاء بالعربي
    state.js            الجلسة، المسارات، الدروس، التقدّم، الدقايق (كلها من السيرفر)
    router.js           مساعدات الراوت
    main.js             الـboot + الرسم + تحميل الشاشات عند الحاجة (lazy)
    ui/
      primitives.js     مكوّنات HTML صغيرة + CSS المكوّنات + mix() لعزل النص اللاتيني
      shell.js          التوب بار + الناڤ بار السفلي
      characters.js     الشخصية: خريطة AVATARS (مسار صورة) + character()
    screens/            شاشة لكل ملف: welcome, auth, onboarding, dashboard, paths, lesson, exam, editor, system
  scripts/
    inline-css.mjs      يضمّن tokens + base + مكوّنات primitives جوه <head> (يمنع layout shift)
    bump.mjs <n>        يزوّد ?v=N على index.html + BUILD في main.js (الـimports الداخلية بلا نسخة عن قصد)
worker.js               كود الـWorker (على جذر الريبو، بيتنشر تلقائيًا من Workers Builds)
wrangler.toml           إعداد الـWorker (name + main + compatibility_date + [ai])
```

**قاعدتان تحكمان المشروع:**
1. مفيش لون ولا مقاس مكتوب جوّا أي مكوّن — كله من `tokens.css`.
2. أي نص لاتيني أو كود جوه جملة عربية بيتعزل بـ`<bdi dir="ltr">` عن طريق `mix()` في `primitives.js` — مش إصلاح حالة بحالة. الأداة بتعزل المصطلح المركّب كوحدة واحدة (`justify-content` مش `justify` و`content`).

## 2.1 لغة التصميم (نيو-بروتاليست ورقي)

اللغة مأخوذة من مرجع المستخدم البصري، وكلها متحوّلة لتوكنز:

| التوكن | القيمة | الاستخدام |
|---|---|---|
| `--violet` | `#7438FF` | الأساسي: أزرار، تمييز، شريط التذكرة |
| `--paper` | `#FFFAF0` | أسطح الكروت (ورق دافي مش أبيض) |
| `--bg` | `#F2EBFF` | خلفية الصفحة |
| `--ink` | `#1D0A4D` | النص وكل الحدود والظلال |
| `--yolk` | `#FFC400` | الزرار الأساسي (CTA) |
| `--lilac` | `#E3D8FF` | خلفيات خفيفة وشيبس |
| `--line` | `2px solid rgba(29,10,77,.28)` | حدود الحقول |
| `--line-strong` | `3px solid #1D0A4D` | حدود الكروت والأزرار |
| `--shadow-btn` | `0 4px 0 #1D0A4D` | ظل صلب تحت كل زرار |
| `--shadow-card` | `0 5px 0 rgba(29,10,77,.22)` + ظل ناعم | ظل الكروت |

- الخط: **Cairo** بوزن 900 للعناوين والأرقام (عربي عريض)، IBM Plex Sans Arabic احتياطي، JetBrains Mono للكود.
- الزوايا 16px للكروت و12px للحقول.
- التذكرة: حدود سميكة + شريط بنفسجي 8px فوق + خط متقطع أسفلها (إحساس كوبون مطبوع).
- كلمة «رحلة» عملاقة باهتة في خلفية الترحيب كعنصر ديكوري.
- كل التصميم من التوكنز: تبديل الهوية = تعديل `tokens.css` بس.

## 3. الـAPI

| المسار | مين | بيعمل إيه |
|---|---|---|
| `GET /api/health` | أي حد | حالة السيرفر وعدد المسارات/الدروس/المستخدمين |
| `POST /api/signup` · `POST /api/login` | أي حد | حساب جديد / دخول → `{token, user}` |
| `GET /api/me` | الطالب | بياناته + تقدّمه + دقايقه + `totals` |
| `GET /api/paths` | الطالب | المسارات المنشورة (`?all=1` للأدمن) |
| `GET /api/paths/:id/lessons` | الطالب | دروس المسار (`?all=1` للأدمن) |
| `GET /api/lessons/:id` | الطالب | درس واحد (بيستخدمه المحرر) |
| `POST /api/progress` | الطالب | `{lesson_id, step, done, score}` — آمن للتكرار، مش بيضاعف XP |
| `POST /api/minutes` | الطالب | `{minutes, mode:'add'\|'set'}` |
| `GET /api/chapters` | الطالب | سجل الفصول (أفضل نتيجة، ماسات، عدد المحاولات) |
| `POST /api/chapters/:lessonId/result` | الطالب | حفظ نتيجة محاولة: `best_score` بيزيد بس، والماسات مش بتتضاعف |
| `POST /api/ai/ask` · `GET /api/ai/history` | الطالب | المدرّس الذكي + محادثة الدرس |
| `POST /api/paths` · `PATCH/DELETE /api/paths/:id` | أدمن | إدارة المسارات |
| `POST /api/paths/:id/lessons` · `PATCH/DELETE /api/lessons/:id` | أدمن | إدارة الدروس |
| `POST /api/admin/claim` | مسجّل | يرقّي صاحب التوكن لأدمن بمفتاح `ADMIN_KEY` |

كل عملية كتابة للمحتوى بتتسجل في `audit_log`.

## 4. تعديل درس من غير كود (المحرر)

1. سجّل دخول بحساب دوره `admin` أو `teacher`.
2. من الشريط السفلي: **المحرر** (`#/editor`) → اختار المسار → الدرس.
3. فيه: عنوان الدرس، مدته، وكل بلوكاته (حوار / أهداف / عنوان فرعي / تمرين كود / مثال كود / سؤال سريع / قائمة تحقق). لكل بلوك: نوعه وحقوله وأزرار ↑ ↓ حذف.
4. **معاينة** بترسم البلوكات بنفس شكل الدرس الحقيقي.
5. **احفظ التعديلات** بينفّذ `PATCH /api/lessons/:id`، والتغيير يظهر للطلاب فورًا.

التحقق قبل الحفظ بيمنع: درس بدون عنوان، درس بدون بلوكات، بلوك حوار فاضي، سؤال سريع من غير اختيار صحيح. ولو فيه تعديلات مش محفوظة، الشاشة بتسأل قبل ما تسيبها.

## 5. إضافة درس أو مسار من الـAPI

```bash
# مسار جديد
curl -X POST "$API/api/paths" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' \
  -d '{"id":"sql","name":"SQL","subtitle":"قواعد البيانات والاستعلامات","tint":"52 211 153","position":6}'

# درس جديد جوه مسار
curl -X POST "$API/api/paths/python/lessons" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'content-type: application/json' \
  -d '{"slug":"functions","title":"الدوال: أول دالة في بايثون","position":4,"minutes":9,
       "body":{"blocks":[...]},"published":true}'
```

- `slug` ثابت وما يتغيّرش بعد النشر (الـupsert عليه).
- `published:false` = الدرس متخفي عن الطلاب وبيظهر للأدمن بس.
- `id` المسار: حروف إنجليزي صغيرة وأرقام و`+ _ -` بس.

## 6. شكل البلوكات (`body.blocks`)

```json
[
  {"type":"goals","title":"ما ستتعلمه","items":["...","..."]},
  {"type":"dialogue","speaker":"teacher","state":"explain","text":"..."},
  {"type":"subheading","text":"..."},
  {"type":"code_example","lang":"js","lines":["const x = 1;"]},
  {"type":"exercise","title":"جرّب","task":"...","instructions":["..."],"starter_code":"","expected":"3"},
  {"type":"inline_question","prompt":"...","choices":[{"text":"...","correct":true},{"text":"...","correct":false}]},
  {"type":"checklist","items":["...","..."]}
]
```

أي شاشة بتقرا البلوكات لازم تتحقق بـ`Array.isArray` الأول — درس جديد ممكن يوصل بدون `blocks`.

## 7. الشخصية (متغيّر واحد)

```js
// v2/src/ui/characters.js
export const AVATARS = {
  rafiq: './assets/characters/boy.svg',
  lloyd: './assets/characters/boy.svg'
};
```

- الشخصية صورة واحدة (الولد). مفيش أي ماسكوت تاني في المنصة.
- تبديل الرسمة = تغيير المسار في `AVATARS` وبس، أو استبدال ملف `boy.svg`.
- «رفيق» اسم المعلّم في النص، وأفاتاره نفس الصورة.

## 8. المكتبات

مفيش مكتبة JavaScript واحدة في المشروع:

- **خطوط**: IBM Plex Sans Arabic (النص) + IBM Plex Sans (اللاتيني) + JetBrains Mono (الكود) من Google Fonts، بأوزان مختارة ومحّمّلة مسبقًا.
- **CSS**: متغيّرات، `clamp()`، `prefers-reduced-motion`، `prefers-color-scheme`. مفيش Tailwind ولا فريمورك.
- **الـWorker**: Web Crypto (PBKDF2 + HMAC) وFetch، وNeon عبر HTTP (`/sql`) بدون مكتبة، وWorkers AI للردود.
- **الاختبار**: Lighthouse من Chrome المحلي + curl لكل مسار.

## 9. الأمان

- الباسوردات: PBKDF2-SHA256، ١٠٠ ألف دورة، ملح عشوائي لكل مستخدم.
- التوكن: JWT موقّع HMAC-SHA256، صلاحية ٣٠ يوم، ومافيش بيانات حساسة جوّاه (بس `uid`).
- كل استعلام مربوط بـ`user_id` من التوكن — مفيش endpoint بياخد `user_id` من العميل.
- الأدمن بس يقدر يكتب محتوى؛ أي حد تاني بياخد 403.

## 10. النشر

```bash
node scripts/inline-css.mjs      # يضمّن الـCSS في <head>
node scripts/bump.mjs 51         # يزوّد ?v=N على index.html + BUILD في main.js
# ارفع index.html + main.js + الملفات المتغيرة على main
```

- GitHub Pages بيخدم من `main`، والكاش قوي (`max-age=600` للملفات). الـimports الداخلية **بلا رقم نسخة** عن قصد: لو كل ملف خد رقمه، أي bump بيكوّن نسختين من `state.js` والبيانات بتضيع. رقم النسخة موجود في مدخل `main.js` وفي تحميل الشاشات (`import(...?v=${BUILD})`)، والملفات اللي بتتغيّر كتير (زي `primitives.js`) بتاخد نسخة صريحة.
- بعد كل نشر: استنى ~دقيقة لبناء Pages، وبعدين افتح الصفحة بـ`?v=N&cb=عشوائي` واتأكد إن التغيير ظاهر فعلاً.
- الـWorker بيتنشر تلقائيًا من Workers Builds مع أي push على `main` (فيه `wrangler.toml`).

## 11. التشغيل محليًا

مفيش build:

```bash
python3 -m http.server 8080     # ثم افتح http://localhost:8080/v2/index.html
```

الـAPI بيقبل أصل `https://nexora-deploy-dotcom.github.io` بس؛ محليًا ضيف الأصل في `ORIGIN` جوّا `worker.js`.

## 12. أرقام مرجعية (Lighthouse، موبايل)

قياس حقيقي على **التصميم الحالي** (v=59) بـLighthouse 12 وChrome headless، موبايل بمحاكاة تباطؤ 4G:

| المقياس | القيمة |
|---|---|
| الأداء | ١٠٠ |
| الوصولية | ١٠٠ |
| أفضل الممارسات | ١٠٠ |
| SEO | ١٠٠ |
| FCP | ٠٫٩ ث |
| LCP | ١٫١ ث |
| TBT | ٥٠ مللي |
| CLS | ٠٫٠١٣ |
| إجمالي الوزن | ٨٨ كيلوبايت |

أرقام لكل شاشة (Lighthouse 12، موبايل، على الموقع الحي v=64):

| الشاشة | الأداء | الوصولية | أفضل الممارسات | SEO |
|---|---|---|---|---|
| الترحيب | ١٠٠ | ١٠٠ | ١٠٠ | ١٠٠ |
| المسارات | ٩٨ | ١٠٠ | ١٠٠ | ١٠٠ |
| الدرس | ٩٧ | ١٠٠ | ١٠٠ | ١٠٠ |
| الاختبار | ٩٨ | ١٠٠ | ١٠٠ | ١٠٠ |

إزاي القياس اتظبط: الخط (Cairo) بقى مستضاف معانا في `assets/fonts/` بدل خطوط جوجل، وده شال طلبين خارجيين كانوا بيأخروا رسم العنوان الرئيسي (كان LCP ٣٫٩ ثانية والنتيجة ٨٨). أمر القياس:

```bash
npx lighthouse@12 https://nexora-deploy-dotcom.github.io/rihla/v2/index.html \
  --chrome-flags="--headless=new --no-sandbox" --only-categories=performance,accessibility,best-practices,seo
```

