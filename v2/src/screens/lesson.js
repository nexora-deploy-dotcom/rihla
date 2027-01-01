import { chip, ar, minutesLabel } from '../ui/primitives.js';
import { character } from '../ui/characters.js';
import { state, completeLesson, signedIn } from '../state.js';
import { contentApi } from '../api.js';

const blocks = (l) => Array.isArray(l?.body?.blocks) ? l.body.blocks
  : (Array.isArray(l?.body?.steps) ? l.body.steps : []);

const bubble = (b) => {
  const teacher = b.who !== 'friend';
  return `<div class="dialog ${teacher ? 'teacher' : 'learner'}" data-state="${b.state || (teacher ? 'explain' : 'listen')}">
    ${character(teacher ? 'rafiq' : 'friend', b.state || (teacher ? 'explain' : 'listen'), 70)}
    <div class="bubble ${teacher ? 'b-teacher' : 'b-learner'}">${b.text}</div>
  </div>`;
};

const goals = (b) => `<section class="card goals">
  <div class="fine">${b.title || 'ما ستتعلمه في هذا الدرس'}</div>
  <ul class="list" style="margin-top:14px">${(b.points || []).map(p => `<li><b>•</b><span>${p}</span></li>`).join('')}</ul>
</section>`;

const exercise = (b, i) => `<section class="card exercise" data-ex="${i}">
  <div class="exbar"><span class="exbadge">${ar(b.badge || i + 1)}</span><span class="exlabel">${b.title || 'هيا نجرّب!'}</span></div>
  <p class="sub" style="margin-top:14px;font-weight:700;color:var(--ink)">${b.task || 'جرّب كتابة الكود!'}</p>
  ${(b.instructions || []).length ? `<ol class="instr">${b.instructions.map(x => `<li>${x}</li>`).join('')}</ol>` : ''}
  ${(b.hints || []).length ? `<details class="hints"><summary>تلميحات</summary><ul class="list">${b.hints.map(h => `<li><b>•</b><span>${h}</span></li>`).join('')}</ul></details>` : ''}
  ${b.example ? `<details class="hints"><summary>مثال</summary><pre class="example">${b.example.replace(/</g, '&lt;')}</pre></details>` : ''}
  <div class="editorwrap">
    <pre class="gutter" aria-hidden="true">${(b.start || '').split('\n').map((_, n) => n + 1).join('\n')}</pre>
    <textarea class="editor" spellcheck="false" data-lang="${b.lang || 'python'}">${(b.start || '').replace(/</g, '&lt;')}</textarea>
  </div>
  <div class="row" style="gap:12px;margin-top:14px;flex-wrap:wrap">
    <button class="btn btn-yolk run" style="height:56px">تشغيل الكود</button>
    <button class="btn btn-ghost reset">أعد المحاولة</button>
  </div>
  <pre class="out" data-empty="1">وحدة النتائج</pre>
</section>`;

const imageBlock = (b) => `<section class="card">
  <div class="fine">${b.title || 'ما الذي سنقوم بصنعه'}</div>
  <div class="beforeafter">
    <div><div class="fine" style="color:var(--ink-2)">قبل</div><pre class="example">${(b.before || '').replace(/</g, '&lt;')}</pre></div>
    <div><div class="fine" style="color:var(--ink-2)">بعد</div><pre class="example">${(b.after || '').replace(/</g, '&lt;')}</pre></div>
  </div>
  ${(b.caption || []).map(c => `<p class="sub">${c}</p>`).join('')}
</section>`;

const checklist = (b) => `<section class="card check" data-check>
  <div class="fine">تحقق من النقاط الأساسية</div>
  <div class="stack" style="gap:10px;margin-top:14px">
    ${(b.items || []).map((it, i) => `<label class="checkrow"><input type="checkbox" data-c="${i}" /><span>${it}</span></label>`).join('')}
  </div>
  <button class="btn btn-primary" id="checkDone" style="width:100%;margin-top:18px" disabled>لسه — علّم على النقط الأول</button>
</section>`;

export const render = () => {
  const l = state.lesson;
  if (!l) return `<main class="wrap"><section class="section"><div class="card" style="text-align:center;max-width:520px;margin-inline:auto">
      <div class="fine">مفيش درس مفتوح</div><h3 style="margin-top:10px">اختار مسارك الأول</h3>
      <div style="margin-top:20px"><a class="btn btn-primary" href="#/paths" style="width:100%">شوف المسارات</a></div></div></section></main>`;
  const bs = blocks(l);
  if (!bs.length) return `<main class="wrap"><section class="section"><div class="card" style="text-align:center;max-width:520px;margin-inline:auto">
      <div class="fine">${l.title}</div><h3 style="margin-top:10px">الدرس لسه بيتجهّز</h3>
      <div style="margin-top:20px"><a class="btn btn-primary" href="#/paths" style="width:100%">رجوع للمسارات</a></div></div></section></main>`;
  return `<main class="wrap"><section class="section lecture">
    <div class="between"><div class="fine">${l.title}</div><div class="row" style="gap:10px">${chip(minutesLabel(l.minutes))}</div></div>
    <div class="stack" style="gap:18px;margin-top:20px">
      ${bs.map((b, i) => b.kind === 'goals' ? goals(b)
        : b.kind === 'dialogue' ? bubble(b)
        : b.kind === 'exercise' ? exercise(b, i)
        : b.kind === 'image' ? imageBlock(b)
        : b.kind === 'checklist' ? checklist(b)
        : '').join('')}
    </div>
    <div class="row" style="gap:12px;margin-top:24px;flex-wrap:wrap">
      <a class="btn btn-ghost" href="#/paths">العودة إلى الدروس</a>
      <a class="btn btn-primary" href="#/exam" style="flex:1">الانتقال إلى اختبار الفصل</a>
    </div>
  </section></main>`;
};

export const load = async (params) => {
  const id = params && params[0];
  try {
    state.lesson = id ? (await contentApi.lesson(id)).lesson : (state.lessons || [])[0] || null;
  } catch { state.lesson = null; }
};

export const mount = (root) => bind(root);

function bind(root) {
  root.querySelectorAll('.exercise').forEach(card => {
    const ta = card.querySelector('.editor');
    const out = card.querySelector('.out');
    const start = ta.value;
    card.querySelector('.reset').onclick = () => { ta.value = start; out.className = 'out'; out.textContent = 'وحدة النتائج'; };
    card.querySelector('.run').onclick = () => {
      const logs = [];
      const fake = { log: (...a) => logs.push(a.map(String).join(' ')) };
      const lang = ta.dataset.lang;
      try {
        if (lang === 'python') {
          out.className = 'out';
          out.textContent = 'محرر بايثون محتاج مشغّل — هيتوصل في مرحلة التشغيل البعيد. الكود اتسجّل.';
          return;
        }
        new Function('console', ta.value)(fake);
        out.className = 'out ok';
        out.textContent = logs.join('\n') || '(مفيش مخرجات)';
        const dlg = card.previousElementSibling;
        if (dlg && dlg.classList.contains('dialog')) {
          const svg = dlg.querySelector('.ch');
          if (svg) dlg.dataset.state = 'encourage';
        }
      } catch (e) { out.className = 'out err'; out.textContent = 'خطأ: ' + e.message; }
    };
  });
  const check = root.querySelector('[data-check]');
  if (check) {
    const boxes = [...check.querySelectorAll('input[type=checkbox]')];
    const btn = check.querySelector('#checkDone');
    const sync = () => {
      const n = boxes.filter(b => b.checked).length;
      btn.disabled = n < boxes.length;
      btn.textContent = n < boxes.length ? `${ar(n)} من ${ar(boxes.length)}` : `خلّصت ${ar(n)} من ${ar(boxes.length)} — يلا للاختبار`;
    };
    boxes.forEach(b => b.onchange = sync);
    sync();
    btn.onclick = async () => {
      if (signedIn() && state.lesson) { try { await completeLesson(state.lesson.id, { step: blocks(state.lesson).length, score: 100 }); } catch {} }
      location.hash = '#/exam';
    };
  }
}
