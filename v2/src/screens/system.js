// صفحة /system — العقد البصري بين التوكنز والمكوّنات.
import { card, btn, field, chip, steps, bar, ticket } from '../ui/primitives.js?v=69';

const swatches = [
  ['--violet', 'خلفية الصفحة · خطوط الأمان · تعبئة التقدّم'],
  ['--violet-hi', 'الكلمة العملاقة الخلفية'],
  ['--violet-lo', 'الظل الصلب تحت الأزرار الغامقة'],
  ['--paper', 'ألواح الخطوات · شارات الأرقام'],
  ['--ink', 'النص · الحدود · تعبئة الزر الغامق'],
  ['--ink-2', 'نص ثانوي'],
  ['--yolk', 'الخطوة النشطة · الزر الأصفر'],
  ['--lilac', 'زر ثانوي'],
  ['--bad', 'خطأ']
];

export function renderSystem() {
  return `
  <header class="wrap" style="padding:clamp(28px,5vw,64px) 0 24px;position:relative;overflow:hidden">
    <div class="ghost-word" style="position:absolute;inset-inline-start:-10px;top:0">SYSTEM</div>
    <div style="position:relative">
      <div class="fine">رحلة · نظام التصميم</div>
      <h1 class="hero-type" style="margin-top:14px">نظام<br/>واحد</h1>
      <p class="body-type" style="max-width:52ch;margin-top:18px;color:var(--paper);opacity:.92">
        كل لون ومقاس في المنصة بيطلع من <span class="latin">tokens.css</span>. الصفحة دي بتعرض التوكنز والمكوّنات
        قبل ما تدخل أي شاشة — لو حاجة مش موجودة هنا، مش مسموح تستخدمها هناك.
      </p>
    </div>
  </header>

  <main class="wrap stack" style="padding-bottom:80px">

    <section class="stack" style="gap:16px">
      <h2 class="section-type">الألوان</h2>
      <div class="swatch-grid">
        ${swatches.map(([token, use]) => `
          <div class="card" style="padding:16px;display:flex;gap:14px;align-items:center">
            <span style="width:56px;height:56px;border-radius:12px;border:var(--line);background:var(${token});flex:0 0 auto"></span>
            <span>
              <b class="mono" style="font-size:13px;display:block">${token}</b>
              <span style="font-size:13px;color:var(--ink-2);line-height:1.5">${use}</span>
            </span>
          </div>`).join('')}
      </div>
    </section>

    <section class="stack" style="gap:16px">
      <h2 class="section-type">الخطوط</h2>
      ${card({
        title: 'هيرو',
        sub: 'العربي: وزن ٩٠٠ بدون تمدد ولا tracking سالب · اللاتيني: Archivo بعرض ١٢٥٪',
        body: `<div class="hero-type" style="margin-top:18px">اتعلّم بالعربي</div>
               <div class="hero-type latin" style="margin-top:10px;font-size:min(var(--t-hero),15vw)">BUILD IT</div>`
      })}
      ${card({
        title: 'عنوان قسم',
        sub: '٤٧px على الديسكتوب · ٣٠px على الموبايل',
        body: `<div class="section-type" style="margin-top:14px">إزاي بتمشي</div>`
      })}
      ${card({
        title: 'نص عادي وحقل',
        sub: 'النص ١٨px/١.٤٥ · الحقل ٧٦px بارتفاع ثابت',
        body: `<p class="body-type" style="margin:14px 0 18px;color:var(--ink-2)">
                 شرح قصير ← كود بتكتبه ← تصحيح فوري. كل خطوة بتقولك اللي بعدها.
               </p>
               ${field('إيميلك', { type: 'email', placeholder: 'you@example.com' })}`
      })}
    </section>

    <section class="stack" style="gap:16px">
      <h2 class="section-type">الأزرار</h2>
      ${card({
        title: 'ثلاث حالات بس',
        sub: 'أساسي غامق · أصفر للفعل الرئيسي · ثانوي صغير — كلها حدود ٣px وظل صلب',
        body: `<div class="row" style="flex-wrap:wrap;gap:18px;margin-top:20px">
                 ${btn('ابدأ الدرس', 'primary')}
                 ${btn('يلا بينا', 'yolk')}
                 ${btn('شوف المسارات', 'ghost')}
               </div>`
      })}
    </section>

    <section class="stack" style="gap:16px">
      <h2 class="section-type">الخطوات والتقدّم</h2>
      ${card({
        title: 'دائرة الخطوة',
        sub: 'الخطوة النشطة أصفر · المكتملة غامق بظل · الانتقال spring ٣٥٠ms',
        body: `<div style="margin-top:22px">${steps(4, 1, 1)}</div>
               <div style="margin-top:26px">${bar(45)}</div>
               <div class="row" style="gap:10px;margin-top:16px">${chip('٤٥٪ من الهدف')}${chip('اليوم', 'yolk')}${chip('سلسلة ٧ أيام', 'lilac')}</div>`
      })}
    </section>

    <section class="stack" style="gap:16px">
      <h2 class="section-type">كارت التذكرة</h2>
      <p class="body-type" style="color:var(--paper);opacity:.9;max-width:52ch">
        الحواف المشرشرة والثقوب والباركود كلهم كود — بيتمددوا مع أي عرض من غير صورة.
      </p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px">
        ${ticket({ head: 'الدرس ٤ من ٦', title: 'الحلقات: for و while', meta: 'الأساسيات · ١٤ دقيقة', code: 'RHL-2027-0004', cut: '62%' })}
        ${ticket({ head: 'المهارة', title: 'المتغيرات والأنواع', meta: 'مستوى ٢ · ٧٨٪ إتقان', code: 'RHL-SKILL-02', cut: '56%' })}
      </div>
    </section>

    <section class="stack" style="gap:16px">
      <h2 class="section-type">الحركة</h2>
      ${card({
        title: 'قواعد ثابتة',
        sub: 'تبديل اللوحة ٤٢٠ms · دائرة الخطوة ٣٥٠ms spring · الأزرار ١٢٠ms · كله بيتوقف مع prefers-reduced-motion',
        body: `<div class="row" style="gap:14px;margin-top:18px">
                 <span class="mono" style="font-size:13px;color:var(--ink-2)">cubic-bezier(.2,.8,.2,1)</span>
                 <span class="mono" style="font-size:13px;color:var(--ink-2)">cubic-bezier(.3,1.6,.5,1)</span>
               </div>`
      })}
    </section>

    <footer class="fine" style="color:var(--paper);opacity:.75;padding:18px 0 40px">
      رحلة · نظام التصميم · مبني على توكنز kiyoro · بلا أي علامة أو لوجو من مصدرها
    </footer>
  </main>`;
}
