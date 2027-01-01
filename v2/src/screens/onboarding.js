import { steps, field, btn } from '../ui/primitives.js?v=38';
const KEY = 'rihla:onboarding';
export const draft = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const saveDraft = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const Q = [
  { k: 'goal', t: 'إيه هدفك؟', opts: [['job', 'شغل في البرمجة', 'أبدأ من الصفر'], ['uni', 'الجامعة والدراسة', 'مشروع تخرج أو مادة'], ['fun', 'أتعلم للفكرة', 'حب استطلاع']] },
  { k: 'level', t: 'مستواك إيه؟', opts: [['zero', 'مبتدئ خالص', 'عمري ما كتبت كود'], ['some', 'جرّبت قبل كده', 'عرفت أساسيات وبطّلت'], ['ok', 'بكتب كود', 'عايز أظبط الأساسيات']] },
  { k: 'time', t: 'وقتك اليومي؟', opts: [['15', '١٥ دقيقة', 'على السريع'], ['30', '٣٠ دقيقة', 'المتوسط'], ['60', 'ساعة', 'عندي وقت']] },
  { k: 'path', t: 'تبدأ بإيه؟', opts: [['python', 'Python', 'الأكثر بداية'], ['javascript', 'JavaScript', 'للويب'], ['html', 'HTML', 'بنية الصفحات']] }
];
export const render = () => {
  const d = draft(); const i = Math.min(3, Number(d.step) || 0); const q = Q[i];
  return `<main class="wrap"><section class="section pane">
    <div class="between"><div class="fine">الخطوة ${i + 1} من ٤</div><a href="#/welcome" class="fine">تخطّي</a></div>
    <div style="margin:18px 0 26px">${steps(4, i, i)}</div>
    <h1 class="section-type" style="max-width:20ch">${q.t}</h1>
    <div class="stack" style="gap:14px;margin-top:26px;max-width:560px">
      ${q.opts.map(([v, label, sub]) => `<button class="choice" data-k="${q.k}" data-v="${v}" aria-pressed="${d[q.k] === v}">
        <span>${label}<small>${sub}</small></span><span aria-hidden="true">←</span></button>`).join('')}
    </div>
    <div class="row" style="gap:14px;margin-top:28px;max-width:560px">
      ${i > 0 ? `<a class="btn btn-ghost" href="#" data-back="1">رجوع</a>` : ''}
      <button class="btn btn-primary" id="obNext" style="flex:1" ${d[q.k] ? '' : 'disabled'} style="flex:1;opacity:${d[q.k] ? 1 : .5}">
        ${i === 3 ? 'يلا نبدأ' : 'كمّل'}
      </button>
    </div>
  </section></main>`;
};
// إعادة رسم في المكان بدل location.reload (أسرع وأخف على الموبايل)
const rerender = () => {
  const app = document.getElementById('app');
  const main = app && app.querySelector('main');
  if (!main) { location.reload(); return; }
  const holder = document.createElement('div');
  holder.innerHTML = render();
  main.replaceWith(holder.querySelector('main'));
  mount();
};

export const mount = () => {
  const d = draft();
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    d[b.dataset.k] = b.dataset.v; saveDraft(d); rerender();
  });
  const back = document.querySelector('[data-back]');
  if (back) back.onclick = (e) => { e.preventDefault(); d.step = Math.max(0, (Number(d.step) || 0) - 1); saveDraft(d); rerender(); };
  const nx = document.getElementById('obNext');
  if (nx) nx.onclick = () => {
    const cur = Number(d.step) || 0;
    if (cur < 3) { d.step = cur + 1; saveDraft(d); rerender(); }
    else { d.done = true; saveDraft(d); location.hash = '#/dashboard'; }
  };
};
