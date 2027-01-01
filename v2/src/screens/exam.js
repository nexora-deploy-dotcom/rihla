import { steps, chip } from '../ui/primitives.js';

const QS = [
  { q: 'إيه ناتج `range(5)`؟', options: ['0 1 2 3 4', '1 2 3 4 5', '0 1 2 3 4 5'], answer: 0, why: 'range(5) بيبدأ من 0 ويقف قبل 5.' },
  { q: 'إمتى نستخدم `while` بدل `for`؟', options: ['لما عدد التكرارات معروف', 'لما التكرار يعتمد على شرط', 'الاتنين زي بعض'], answer: 1, why: 'while للتكرار المشروط، وfor للتكرار المعدود.' },
  { q: 'إيه الفرق بين `let` و`const`؟', options: ['مفيش فرق', 'const مش بتتغير بعد التعريف', 'let أسرع'], answer: 1, why: 'const بتربط القيمة مرة واحدة.' },
  { q: 'إيه اللي بيحصل لو شرط `if` طلع false؟', options: ['الكود بيتوقف', 'بيتنفّذ بلوك else لو موجود', 'بيتكرر'], answer: 1, why: 'else هو المسار البديل.' },
  { q: 'ليه بنكتب `===` بدل `==`؟', options: ['أسرع', 'بتقارن النوع كمان', 'مفيش فرق'], answer: 1, why: '=== بتمنع تحويل الأنواع المفاجئ.' },
  { q: 'إيه وظيفة `console.log`؟', options: ['بتطبع قيمة', 'بتحفظ في الداتابيز', 'بتوقف البرنامج'], answer: 0, why: 'console.log للطباعة أثناء التطوير.' }
];
let mode = 'intro', i = 0, right = 0, picked = null;

export const render = () => {
  if (mode === 'intro') {
    return `<main class="wrap"><section class="section">
      <div class="fine">اختبار المسار</div>
      <h1 class="section-type" style="margin-top:10px">اختبار الأساسيات</h1>
      <div class="grid-2" style="margin-top:24px">
        <div class="card">
          <h3>قبل ما تبدأ</h3>
          <table class="table">
            <tr><th>عدد الأسئلة</th><td>${QS.length}</td></tr>
            <tr><th>المدة</th><td>١٠ دقايق</td></tr>
            <tr><th>درجة النجاح</th><td>٦٠٪ (${Math.ceil(QS.length * 0.6)} إجابات صح)</td></tr>
            <tr><th>المحاولات</th><td>مفتوحة</td></tr>
          </table>
          <div style="margin-top:22px"><button class="btn btn-yolk" id="start" style="width:100%">ابدأ الاختبار</button></div>
        </div>
        <div class="card">
          <h3>بيتحسب إزاي</h3>
          <ul class="list" style="margin-top:14px">
            <li><b>•</b><span>كل سؤال بدرجة واحدة، مفيش خصم للإجابة الغلط.</span></li>
            <li><b>•</b><span>تقدر تراجع شرح كل سؤال بعد ما تختار.</span></li>
            <li><b>•</b><span>النتيجة بتتحفظ في حسابك وتظهر في تقدّمك.</span></li>
          </ul>
          <div class="row" style="gap:10px;margin-top:18px">${chip('٦ أسئلة')}${chip('١٠ دقايق')}${chip('٦٠٪ نجاح', 'lilac')}</div>
        </div>
      </div>
    </section></main>`;
  }
  if (mode === 'result') {
    const pct = Math.round(right / QS.length * 100);
    const pass = pct >= 60;
    return `<main class="wrap"><section class="section pane">
      <div class="card" style="text-align:center;max-width:560px;margin-inline:auto">
        <div class="row" style="justify-content:center;margin-bottom:10px"><span class="avatar-slot sm" title="مساعدك في رحلة">؟</span></div>
        <div class="fine">${pass ? 'نجحت' : 'لسه محتاج مراجعة'}</div>
        <h1 class="hero-type" style="font-size:var(--t-h);margin-top:10px">${pct}٪</h1>
        <p class="sub">${right} إجابات صح من ${QS.length}</p>
        <div style="margin-top:20px">${steps(QS.length, -1, right)}</div>
        <div class="row" style="gap:12px;margin-top:24px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" id="again">جرّب تاني</button>
          <a class="btn btn-ghost" href="#/dashboard">رجوع للداشبورد</a>
        </div>
      </div>
    </section></main>`;
  }
  const q = QS[i];
  return `<main class="wrap"><section class="section pane">
    <div class="between"><div class="fine">سؤال ${i + 1} من ${QS.length}</div>${chip(`${right} صح`)}</div>
    <div style="margin:18px 0 22px">${steps(QS.length, i, i)}</div>
    <div class="card">
      <h3>${q.q}</h3>
      <div class="stack" style="gap:10px;margin-top:18px">
        ${q.options.map((o, oi) => `<button class="choice" data-o="${oi}" ${picked !== null ? 'aria-pressed="' + (picked === oi) + '"' : ''}>${o}</button>`).join('')}
      </div>
      <div class="out" id="why" style="display:none"></div>
    </div>
    <div class="row" style="gap:12px;margin-top:22px">
      <button class="btn btn-primary" id="next" style="flex:1" ${picked === null ? 'disabled' : ''}>${i === QS.length - 1 ? 'شوف النتيجة' : 'السؤال اللي بعده'}</button>
    </div>
  </section></main>`;
};

export const mount = (root) => {
  if (mode === 'intro') {
    root.querySelector('#start').onclick = () => { mode = 'quiz'; i = 0; right = 0; picked = null; root.innerHTML = render(); mount(root); };
    return;
  }
  if (mode === 'result') {
    root.querySelector('#again').onclick = () => { mode = 'intro'; root.innerHTML = render(); mount(root); };
    return;
  }
  const q = QS[i];
  root.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    if (picked !== null) return;
    picked = Number(b.dataset.o);
    const ok = picked === q.answer;
    if (ok) right++;
    const why = root.querySelector('#why');
    why.style.display = 'block';
    why.className = 'out ' + (ok ? 'ok' : 'err');
    why.textContent = (ok ? '✓ ' : '✗ ') + q.why;
    root.querySelector('#next').disabled = false;
  });
  root.querySelector('#next').onclick = () => {
    if (i === QS.length - 1) { mode = 'result'; root.innerHTML = render(); mount(root); return; }
    i++; picked = null; root.innerHTML = render(); mount(root);
  };
};
