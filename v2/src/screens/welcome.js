import { btn, ticket } from '../ui/primitives.js?v=43';
export const render = () => `
<main class="wrap">
  <section class="section" style="position:relative;overflow:hidden">
    <div class="ghost-word" aria-hidden="true">رحلة</div>
    <div class="hero-grid">
      <div style="position:relative;max-width:24ch">
        <div class="fine">منصة عربية · تعلّم بالكود</div>
        <h1 class="hero-type" style="margin-top:22px">اتعلّم<br/>بالعربي</h1>
        <p class="body-type" style="margin-top:20px;max-width:46ch">
          مسارات واضحة، دروس بمحرر كود حقيقي، ومدرّس بيرد عليك بالعربي.
          كل شاشة بتقولك خطوتك الجاية بالظبط.
        </p>
        <div class="row" style="gap:14px;margin-top:26px;flex-wrap:wrap">
          <a href="#/onboarding" class="btn btn-yolk">ابدأ في ٣ دقايق</a>
          <a href="#/paths" class="btn btn-primary">شوف المسارات</a>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="code-card">
          <span class="dots"><i></i><i></i><i></i></span>
          <pre dir="ltr"><span class="k">name</span> = <span class="s">"محمود"</span>
<span class="k">print</span>(<span class="s">f"أهلًا {name}"</span>)</pre>
        </div>
        <img class="hero-boy" src="./assets/characters/boy.svg" alt="" width="96" height="96" />
      </div>
    </div>
  </section>
  <section class="section grid-2">
    ${ticket({ head: 'تذكرة البداية', title: 'مسار Python', meta: '٨ دروس · من الصفر', code: 'RHL-START-01', cut: '60%' })}
    <div class="stack" style="gap:16px">
      ${['اختار مسارك — مسار واحد في الأول', 'اتعلّم بالممارسة: شرح قصير ← كود بتكتبه ← تصحيح فوري', 'كمّل من حيث وقفت، والتقدّم محفوظ في حسابك']
        .map((t, i) => `<div class="card" style="padding:20px;display:flex;gap:14px;align-items:center">
          <span class="step">${i + 1}</span><span style="font-weight:700">${t}</span></div>`).join('')}
    </div>
  </section>
</main>`;
export const mount = () => {};
