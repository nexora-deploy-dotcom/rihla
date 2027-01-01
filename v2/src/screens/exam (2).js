const iso = s => /[\u0600-\u06FF]/.test(String(s)) ? `<bdi>${s}</bdi>` : `<bdi dir="ltr">${s}</bdi>`;
import { ar, chip, mix } from '../ui/primitives.js?v=70';
import { chapterApi } from '../api.js?v=70';
import { signedIn } from '../state.js?v=70';
import { character } from '../ui/characters.js?v=70';
import { diamondsFor, gradeLabel, passLabel, checkByOutput } from '../exam-logic.js?v=70';

// ٨ أسئلة: تبديل ثابت choice / description — ٤ اختياري + ٤ كود
const QS = [
  { seq: 1, type: 'choice', content: 'إيه ناتج range(5) في بايثون؟',
    choices: [
      { id: 'a', content: '0 1 2 3 4', correct: true, why: 'صح — بيبدأ من ٠ ويقف قبل ٥.' },
      { id: 'b', content: '1 2 3 4 5', correct: false, why: 'لأ — بايثون بيبدأ العدّ من ٠ مش ١.' },
      { id: 'c', content: '0 1 2 3 4 5', correct: false, why: 'لأ — النهاية مش داخلة (٥ مستبعدة).' },
      { id: 'd', content: '5', correct: false, why: 'لأ — ده الطول مش الناتج.' }],
    explanation: 'range(n) بتولّد أرقام من ٠ لـ n-1.', lecture: 'الحلقات' },
  { seq: 2, type: 'description', content: 'اكتب كود يطبع الأرقام من ١ لـ ٣ كل واحد في سطر.',
    expected: '1\n2\n3', model: 'for (let i = 1; i <= 3; i++) {\n  console.log(i);\n}',
    explanation: 'أي حل بيطبع 1 ثم 2 ثم 3 صح — التصحيح بالمخرجات مش بشكل الكود.', lecture: 'الحلقات' },
  { seq: 3, type: 'description', content: 'اعمل متغير باسم age وقيمته 26 واطبعه.',
    expected: '26', model: 'const age = 26;\nconsole.log(age);',
    explanation: 'const أو let الاتنين مقبولين — المهم الناتج.', lecture: 'المتغيرات' },
  { seq: 4, type: 'choice', content: 'إمتى نستخدم while بدل for؟',
    choices: [
      { id: 'a', content: 'لما عدد التكرارات معروف', correct: false, why: 'لأ — ده مكان for.' },
      { id: 'b', content: 'لما التكرار يعتمد على شرط', correct: true, why: 'صح — while بيفضل يلف لحد ما الشرط يبقى false.' },
      { id: 'c', content: 'الاتنين زي بعض', correct: false, why: 'لأ — فيه فرق في القراءة والأمان.' },
      { id: 'd', content: 'لما مفيش تكرار', correct: false, why: 'لأ — كده مش محتاج حلقة أصلاً.' }],
    explanation: 'for للتكرار المعدود، while للتكرار المشروط.', lecture: 'الحلقات' },
  { seq: 5, type: 'choice', content: 'إيه الفرق بين let و const؟',
    choices: [
      { id: 'a', content: 'مفيش فرق', correct: false, why: 'لأ — فيه فرق في إعادة الربط.' },
      { id: 'b', content: 'const مايتمسحش بعد البلوك', correct: false, why: 'لأ — ده فرق var و let.' },
      { id: 'c', content: 'const مش بتتغير بعد التعريف', correct: true, why: 'صح — الربط ثابت، لكن محتوى الكائن ممكن يتغير.' },
      { id: 'd', content: 'let أسرع', correct: false, why: 'لأ — مفيش فرق في السرعة.' }],
    explanation: 'const تربط مرة واحدة، let تسمح بإعادة الربط.', lecture: 'المتغيرات' },
  { seq: 6, type: 'description', content: 'اكتب شرط يطبع "ناجح" لو الدرجة ٥٠ أو أكتر.',
    expected: 'ناجح', model: 'const score = 60;\nif (score >= 50) {\n  console.log("ناجح");\n}',
    explanation: 'لازم يكون فيه شرط >= ٥٠ وطباعة "ناجح".', lecture: 'الشروط' },
  { seq: 7, type: 'choice', content: 'ليه بنكتب === بدل ==؟',
    choices: [
      { id: 'a', content: 'أسرع', correct: false, why: 'لأ — مفيش فرق في السرعة.' },
      { id: 'b', content: 'بتقارن النوع كمان', correct: true, why: 'صح — بتمنع تحويل الأنواع المفاجئ.' },
      { id: 'c', content: 'مفيش فرق', correct: false, why: 'لأ — الفرق كبير في السلوك.' },
      { id: 'd', content: 'بتشتغل مع الأرقام بس', correct: false, why: 'لأ — بتشتغل مع أي نوع.' }],
    explanation: '=== مقارنة صارمة: القيمة والنوع.', lecture: 'الشروط' },
  { seq: 8, type: 'description', content: 'اطبع مجموع ٢ + ٣.',
    expected: '5', model: 'console.log(2 + 3);',
    explanation: 'أي كود بيطبع 5 صح.', lecture: 'المتغيرات' }
];

let mode = 'intro', i = 0, answers = {}, startedAt = null, results = null;
let lessonId = 'js-variables';   // بيتغيّر من المسار #/exam/<lessonId>
let best = null;                  // أفضل نتيجة محفوظة في Neon
let saveState = null;             // null | 'saving' | 'saved' | 'failed'

// ---- حفظ محلي (شبكة أمان) + ترحيل مرة واحدة لـNeon لما الاتصال يشتغل ----
const LS_KEY = 'rihla.chapters';
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch { return {}; } };
const writeLocal = (all) => { try { localStorage.setItem(LS_KEY, JSON.stringify(all)); } catch {} };
const localRecord = (id) => readLocal()[id] || null;

// دمج نتيجة جديدة: أفضل نتيجة، الماسات بتبدّل بس لو النتيجة أحسن، المحاولات بتزيد
function mergeRecord(prev, { score, total, diamonds }) {
  if (!prev) return { best_score: score, total, diamonds, attempts: 1, synced: false };
  const better = score > prev.best_score;
  return {
    best_score: Math.max(prev.best_score, score),
    total,
    diamonds: better ? diamonds : prev.diamonds,
    attempts: (prev.attempts || 0) + 1,
    synced: false
  };
}

function saveLocal(id, result) {
  const all = readLocal();
  all[id] = mergeRecord(all[id], result);
  writeLocal(all);
  return all[id];
}

// ترحيل أي نتيجة محلية مش مترحّلة — مرة واحدة، وبعدها بتتعلّم synced
async function migrateLocal(id) {
  const rec = localRecord(id);
  if (!rec || rec.synced) return null;
  try {
    const r = await chapterApi.save(id, { score: rec.best_score, total: rec.total, diamonds: rec.diamonds });
    const all = readLocal();
    all[id] = { ...(r.chapter || rec), synced: true };
    writeLocal(all);
    return all[id];
  } catch {
    return null;
  }
}

const shell = (inner) => `<main class="wrap"><section class="section lecture">${inner}</section></main>`;

export const render = (params) => {
  if (params && params[0]) lessonId = params[0];
  const total = QS.length;
  if (mode === 'intro') return shell(`
    <div class="fine">اختبار الفصل</div>
    <h1 class="section-type" style="margin-top:10px">اختبار الأساسيات</h1>
    <div class="grid-2" style="margin-top:22px">
      <div class="card">
        <h2 style="font-size:22px;font-weight:900;margin:0 0 4px">قبل ما تبدأ</h2>
        <table class="table">
          <tr><th>الأسئلة</th><td>${ar(total)} أسئلة: ${ar(4)} اختياري و${ar(4)} كود</td></tr>
          <tr><th>درجة النجاح</th><td>${ar(7)} من ${ar(8)} أو أكتر</td></tr>
          <tr><th>المحاولات</th><td>مفتوحة — أفضل نتيجة بتتحفظ</td></tr>
          ${best ? `<tr><th>أفضل نتيجة</th><td>${ar(best.best_score)} من ${ar(best.total)}، ${ar(best.diamonds)} ماسات، ${ar(best.attempts)} محاولة</td></tr>` : ''}
          <tr><th>الشرح</th><td>بعد النتيجة لكل سؤال</td></tr>
        </table>
        <p class="sub" style="margin-top:14px">لو جالك RETRY مش بتقدر تنتقل للفصل اللي بعده.</p>
        <div style="margin-top:20px"><button class="btn btn-yolk" id="start" style="width:100%">ابدأ من البداية</button></div>
      </div>
      <div class="card">
        <h2 style="font-size:22px;font-weight:900;margin:0 0 4px">الماسات</h2>
        <p class="sub">كل فصل فيه ${ar(5)} ماسات، وبتتجاب من الاختبار بس.</p>
        <table class="table" style="margin-top:10px">
          <tr><th>النتيجة</th><td>PERFECT</td><td>${ar(5)} ماسات</td></tr>
          <tr><th>${ar(7)} من ${ar(8)}</th><td>CLEAR</td><td>${ar(4)} ماسات</td></tr>
          <tr><th>${ar(5)}–${ar(6)}</th><td>RETRY</td><td>${ar(3)} ماسات</td></tr>
          <tr><th>${ar(4)}</th><td>RETRY</td><td>${ar(2)}</td></tr>
          <tr><th>${ar(2)}–${ar(3)}</th><td>RETRY</td><td>${ar(1)}</td></tr>
        </table>
      </div>
    </div>`);

  if (mode === 'result') {
    const correct = results.filter(r => r.correct).length;
    const d = diamondsFor(correct, total);
    const label = gradeLabel(d);
    const pass = passLabel(d);
    return shell(`
      <div class="card" style="text-align:center">
        <div class="row" style="justify-content:center;gap:8px">${character('rafiq', pass ? 'celebrate' : 'correct', 90)}</div>
        <div class="fine" style="margin-top:10px">${label}</div>
        <h1 class="section-type" style="margin-top:8px">${ar(correct)} من ${ar(total)}</h1>
        <p class="sub">${pass ? 'عدّيت الفصل — تقدر تكمّل للفصل اللي بعده.' : `محتاج ${ar(7)} من ${ar(8)}. جرّب تاني، أفضل نتيجة بس هي اللي بتتحفظ.`}</p>
        ${saveState === 'failed' ? `<p class="fine" style="color:var(--bad);margin-top:10px">النتيجة محفوظة على الجهاز — هتترحّل لحسابك أول ما الاتصال يرجع.</p>` : saveState === 'saved' ? `<p class="fine" style="margin-top:10px;color:var(--ink-2)">النتيجة اتسجلت في حسابك.</p>` : saveState === 'local' ? `<p class="fine" style="margin-top:10px;color:var(--ink-2)">النتيجة محفوظة على الجهاز. سجّل دخول عشان تتحفظ في حسابك.</p>` : ''}
        <div class="row" style="justify-content:center;gap:6px;margin-top:14px">
          ${Array.from({ length: 5 }, (_, k) => `<span style="font-size:26px;opacity:${k < d ? 1 : .25}">◆</span>`).join('')}
        </div>
        <div class="row" style="gap:12px;margin-top:22px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-primary" id="again">أعد المحاولة</button>
          <a class="btn btn-ghost" href="#/lesson">رجوع للدرس</a>
        </div>
      </div>
      <h2 class="section-type" style="margin-top:28px">الشرح</h2>
      <div class="stack" style="gap:14px;margin-top:14px">
        ${QS.map((q, qi) => {
          const r = results[qi];
          return `<div class="card">
            <div class="between"><div class="fine">سؤال ${ar(q.seq)} · ${q.type === 'choice' ? 'اختياري' : 'كود'}</div>
              <span class="chip ${r.correct ? 'yolk' : ''}">${r.correct ? 'صح' : 'غلط'}</span></div>
            <p class="sub" style="color:var(--ink);font-weight:700">${mix(q.content)}</p>
            ${q.type === 'choice'
              ? `<ul class="list" style="margin-top:10px">${q.choices.map(c => `<li><b>${c.correct ? '✓' : '✗'}</b><span>${mix(c.content)} — ${mix(c.why)}</span></li>`).join('')}</ul>`
              : `<div class="beforeafter" style="margin-top:10px">
                   <div><div class="fine" style="color:var(--ink-2)">كودك</div><pre class="example">${(r.answer || '').replace(/</g, '&lt;')}</pre></div>
                   <div><div class="fine" style="color:var(--ink-2)">كود الحل</div><pre class="example">${q.model.replace(/</g, '&lt;')}</pre></div>
                 </div>
                 <p class="sub" style="margin-top:8px">المخرجات المتوقعة: <span class="mono">${q.expected.replace(/\n/g, ' / ')}</span></p>`}
            <p class="sub" style="margin-top:10px">${mix(q.explanation)}</p>
            <div class="fine" style="margin-top:10px;color:var(--ink-2)">مراجعة: ${q.lecture}</div>
          </div>`;
        }).join('')}
      </div>`);
  }

  const q = QS[i];
  return shell(`
    <div class="between"><div class="fine">سؤال ${ar(i + 1)} من ${ar(total)}</div>${chip(q.type === 'choice' ? 'اختياري' : 'كود')}</div>
    <div class="card" style="margin-top:16px">
      <h3>${mix(q.content)}</h3>
      ${q.type === 'choice'
        ? `<div class="stack" style="gap:10px;margin-top:16px">${q.choices.map(c => `<button class="choice" data-c="${c.id}"><span class="dot" aria-hidden="true"></span>${mix(c.content)}</button>`).join('')}</div>`
        : `<div class="editorwrap" style="margin-top:16px"><textarea class="editor" id="ans" spellcheck="false"></textarea></div>
           <div class="row" style="gap:12px;margin-top:14px"><button class="btn btn-yolk" id="run">تشغيل الكود</button></div>
           <pre class="out" id="out">وحدة النتائج</pre>`}
    </div>
    <div class="row" style="gap:12px;margin-top:20px">
      <button class="btn btn-primary" id="next" style="flex:1" disabled>${i === total - 1 ? 'شوف النتيجة' : 'السؤال اللي بعده'}</button>
    </div>`);
};

export const mount = (root) => {
  if (mode === 'intro') {
    if (!best) {
      const loc = localRecord(lessonId);
      if (loc) best = loc;
      if (signedIn()) {
        migrateLocal(lessonId)
          .then(mig => { if (mig) { best = mig; rerender(root); } })
          .catch(() => {});
        chapterApi.list().then(r => {
          const rec = (r.chapters || []).find(c => c.lesson_id === lessonId);
          const loc2 = localRecord(lessonId);
          const pick = rec && (!loc2 || rec.best_score >= loc2.best_score) ? { ...rec, synced: true } : loc2;
          if (pick) { best = pick; rerender(root); }
        }).catch(() => {});
      }
    }
    root.querySelector('#start').onclick = () => { mode = 'quiz'; i = 0; answers = {}; results = null; startedAt = Date.now(); rerender(root); };
    return;
  }
  if (mode === 'result') {
    root.querySelector('#again').onclick = () => { mode = 'intro'; rerender(root); };
    return;
  }
  const q = QS[i];
  const next = root.querySelector('#next');
  if (q.type === 'choice') {
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      answers[i] = b.dataset.c;
      root.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      next.disabled = false;
    });
  } else {
    const ta = root.querySelector('#ans'), out = root.querySelector('#out'), run = root.querySelector('#run');
    run.onclick = () => {
      const chk = checkByOutput(ta.value, q.expected);
      out.className = 'out ' + (chk.correct ? 'ok' : '');
      out.textContent = chk.output ? chk.output : (chk.reason || '(مفيش مخرجات)');
      answers[i] = ta.value;
      next.disabled = ta.value.trim().length === 0;
    };
    ta.oninput = () => { answers[i] = ta.value; next.disabled = ta.value.trim().length === 0; };
  }
  next.onclick = () => {
    if (i < QS.length - 1) { i++; rerender(root); return; }
    results = QS.map((qq, qi) => {
      if (qq.type === 'choice') {
        const picked = qq.choices.find(c => c.id === answers[qi]);
        return { correct: !!picked && picked.correct, answer: answers[qi] };
      }
      const chk = checkByOutput(answers[qi] || '', qq.expected);
      return { correct: chk.correct, answer: answers[qi] || '', output: chk.output };
    });
    mode = 'result';
    const correctNow = results.filter(r => r.correct).length;
    const dia = diamondsFor(correctNow, QS.length);
    best = saveLocal(lessonId, { score: correctNow, total: QS.length, diamonds: dia });
    if (signedIn()) {
      saveState = 'saving';
      chapterApi.save(lessonId, { score: correctNow, total: QS.length, diamonds: dia })
        .then(rec => {
          const all = readLocal();
          all[lessonId] = { ...(rec.chapter || all[lessonId]), synced: true };
          writeLocal(all);
          best = all[lessonId];
          saveState = 'saved';
          rerender(root);
        })
        .catch(() => { saveState = 'failed'; rerender(root); });
    } else {
      saveState = 'local';
    }
    rerender(root);
  };
};

function rerender(root) {
  const app = document.getElementById('app');
  app.innerHTML = app.innerHTML.replace(/<main[\s\S]*<\/main>/, render());
  mount(app);
  window.scrollTo(0, 0);
}
