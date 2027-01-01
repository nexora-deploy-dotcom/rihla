import { steps, btn, chip, ar, minutesLabel } from '../ui/primitives.js';
import { state, completeLesson, signedIn } from '../state.js';
import { contentApi, aiApi } from '../api.js';

let idx = 0;
const cur = () => state.lesson;
const bodySteps = (l) => Array.isArray(l?.body?.steps) ? l.body.steps : [];
const step = () => bodySteps(cur())[idx] || { kind: 'read', title: 'الشرح', md: 'محتوى الدرس هيتحمّل من قاعدة البيانات.' };

export const render = () => {
  const l = cur();
  if (!l) return `<main class="wrap"><section class="section"><div class="card" style="text-align:center;max-width:520px;margin-inline:auto">
      <div class="fine">مفيش درس مفتوح</div>
      <h3 style="margin-top:10px">اختار مسارك الأول</h3>
      <p class="sub">كل مسار فيه دروس مرتبة من الأسهل — أول درس بياخد ٨ دقايق بس.</p>
      <div style="margin-top:20px"><a class="btn btn-primary" href="#/paths" style="width:100%">شوف المسارات</a></div>
    </div></section></main>`;
  if (!bodySteps(l).length) return `<main class="wrap"><section class="section"><div class="card" style="text-align:center;max-width:520px;margin-inline:auto">
      <div class="fine">${l.title}</div>
      <h3 style="margin-top:10px">الدرس لسه بيتجهّز</h3>
      <p class="sub">المحتوى بيتكتب دلوقتي وهيتفتح قريب. جرّب درس تاني من نفس المسار.</p>
      <div style="margin-top:20px"><a class="btn btn-primary" href="#/paths" style="width:100%">رجوع للمسارات</a></div>
    </div></section></main>`;
  const s = step();
  const total = bodySteps(l).length || 1;
  return `<main class="wrap"><section class="section">
    <div class="between"><div class="fine">${l.title}</div><div class="row" style="gap:10px">${chip(minutesLabel(l.minutes))}<span class="avatar-slot sm" title="مساعدك في رحلة">؟</span></div></div>
    <div style="margin:18px 0 18px">${steps(total, idx, idx, { final: true })}</div>
    <details class="chapters">
      <summary>قائمة الفصول <span aria-hidden="true">‹</span></summary>
      <ol>${bodySteps(l).map((s, si) => `<li>${si === idx ? `<b>${si + 1}. ${s.title || ''}</b>` : `${si + 1}. ${s.title || ''}`}</li>`).join('')}</ol>
    </details>
    <div class="card pane">
      <h3>${s.title || ''}</h3>
      ${s.kind === 'read' ? `<p class="sub" style="white-space:pre-line">${s.md || ''}</p>` : ''}
      ${s.kind === 'code' ? `
        <p class="sub">${s.note || 'اكتب الكود وشغّله.'}</p>
        <textarea class="editor" id="ed" spellcheck="false">${(s.start || '').replace(/</g, '&lt;')}</textarea>
        <div class="row" style="gap:12px;margin-top:14px"><button class="btn btn-yolk" id="run">شغّل الكود</button></div>
        <pre class="out" id="out">جاهز…</pre>` : ''}
      ${s.kind === 'quiz' ? `
        ${(s.questions || []).map((q, qi) => `
          <p class="sub" style="margin-top:8px">${q.q}</p>
          <div class="stack" style="gap:10px;margin-top:14px">
            ${q.options.map((o, oi) => `<button class="choice" data-q="${qi}" data-o="${oi}">${o}</button>`).join('')}
          </div>
          <div class="out" id="why${qi}" style="display:none"></div>`).join('')}` : ''}
    </div>
    <div class="row" style="gap:12px;margin-top:22px">
      ${idx > 0 ? `<button class="btn btn-ghost" id="prev">رجوع</button>` : ''}
      <button class="btn btn-primary" id="next" style="flex:1">${idx === total - 1 ? 'خلّص الدرس' : 'كمّل'}</button>
    </div>
  </section></main>`;
};

export const mount = async (root, params) => {
  idx = 0;
  const id = params[0];
  if (id) {
    try { state.lesson = (await contentApi.lesson(id)).lesson; }
    catch { state.lesson = null; }
  } else {
    state.lesson = (state.lessons || [])[0] || null;
  }
  root.innerHTML = render();
  bind(root, params);
};

function bind(root, params) {
  const s = step();
  if (s.kind === 'code') {
    const run = root.querySelector('#run');
    if (run) run.onclick = () => {
      const code = root.querySelector('#ed').value;
      const out = root.querySelector('#out');
      const logs = [];
      const fake = { log: (...a) => logs.push(a.map(String).join(' ')) };
      try {
        new Function('console', code)(fake);
        out.className = 'out ok';
        out.textContent = logs.join('\n') || '(مفيش مخرجات)';
      } catch (e) { out.className = 'out err'; out.textContent = 'خطأ: ' + e.message; }
    };
  }
  if (s.kind === 'quiz') {
    root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
      const q = s.questions[Number(b.dataset.q)];
      const box = root.querySelector('#why' + b.dataset.q);
      const right = Number(b.dataset.o) === q.answer;
      box.style.display = 'block';
      box.className = 'out ' + (right ? 'ok' : 'err');
      box.textContent = (right ? '✓ ' : '✗ ') + q.why;
    });
  }
  const next = root.querySelector('#next');
  if (next) next.onclick = async () => {
    const total = bodySteps(cur()).length || 1;
    if (idx < total - 1) { idx++; root.innerHTML = render(); bind(root, params); window.scrollTo(0, 0); return; }
    if (signedIn() && cur()) { try { await completeLesson(cur().id, { step: total, score: 100 }); } catch {} }
    location.hash = '#/exam';
  };
  const prev = root.querySelector('#prev');
  if (prev) prev.onclick = () => { idx = Math.max(0, idx - 1); root.innerHTML = render(); bind(root, params); };
}
