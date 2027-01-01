import { chip, ar, minutesLabel, mix } from '../ui/primitives.js?v=69';
import { character } from '../ui/characters.js?v=69';
import { state, completeLesson, signedIn, addMinutes } from '../state.js?v=69';
import { contentApi, aiApi } from '../api.js?v=69';

const blocks = (l) => Array.isArray(l?.body?.blocks) ? l.body.blocks
  : (Array.isArray(l?.body?.steps) ? l.body.steps : []);

const bubble = (b) => {
  const teacher = (b.speaker ? b.speaker === 'teacher' : b.who !== 'friend');
  return `<div class="dialog ${teacher ? 'teacher' : 'learner'}" data-state="${b.state || (teacher ? 'explain' : 'listen')}">
    ${character(teacher ? 'rafiq' : 'lloyd', b.state || (teacher ? 'explain' : 'listen'), 70)}
    <div class="bubble ${teacher ? 'b-teacher' : 'b-learner'}">${mix(b.text)}</div>
  </div>`;
};

const goals = (b) => `<section class="card goals">
  <div class="fine">${b.title || 'ما ستتعلمه في هذا الدرس'}</div>
  <ul class="list" style="margin-top:14px">${(b.items || b.points || []).map(p => `<li><b>•</b><span>${mix(p)}</span></li>`).join('')}</ul>
</section>`;

// وقت فعلي على الدرس — بيتحسب في «هدف النهاردة» و«نشاط الأسبوع»
let lessonStart = Date.now();
let credited = false;
const creditOnLeave = () => {
  if (credited || !signedIn() || !state.lesson) return;
  const mins = Math.round((Date.now() - lessonStart) / 60000);
  if (mins < 1) return;
  credited = true;
  addMinutes(mins).catch(() => {});
};
window.addEventListener('hashchange', creditOnLeave);

const clean = (t) => String(t).replace(/^\s*[\(\[]?\s*[٠-٩0-9]{1,2}\s*[\)\]]\s*/, '');

const exercise = (b, i) => `<section class="card exercise" data-ex="${i}">
  <div class="exbar"><span class="exbadge">${ar(b.badge || i + 1)}</span><span class="exlabel">${b.title || 'هيا نجرّب!'}</span></div>
  <p class="sub" style="margin-top:14px;font-weight:700;color:var(--ink)">${b.task || b.instruction || 'جرّب كتابة الكود!'}</p>
  ${(b.instructions || []).length ? `<ol class="instr" style="list-style-type:arabic-indic">${b.instructions.map(x => `<li>${mix(clean(x))}</li>`).join('')}</ol>` : ''}
  ${(b.hints || []).length ? `<details class="hints"><summary>تلميحات</summary><ul class="list">${b.hints.map(h => `<li><b>•</b><span>${h}</span></li>`).join('')}</ul></details>` : ''}
  ${(b.sample || b.example) ? `<details class="hints"><summary>${(b.sample && b.sample.label) || 'مثال'}</summary><pre class="example">${String((b.sample && b.sample.code) || b.example).replace(/</g, '&lt;')}</pre></details>` : ''}
  <div class="editorwrap">
    <pre class="gutter" aria-hidden="true">${(b.starter_code || b.start || '').split('\n').map((_, n) => n + 1).join('\n')}</pre>
    <textarea class="editor" spellcheck="false" aria-label="محرر الكود — اكتب الكود هنا" data-lang="${b.lang || 'python'}">${(b.starter_code || b.start || '').replace(/</g, '&lt;')}</textarea>
  </div>
  <div class="row" style="gap:12px;margin-top:14px;flex-wrap:wrap">
    <button class="btn btn-yolk run" style="height:56px">تشغيل الكود</button>
    <button class="btn btn-ghost reset">أعد المحاولة</button>
  </div>
  <pre class="out" data-empty="1">وحدة النتائج</pre>
</section>`;

const subheading = (b) => `<h3 class="subhead">${mix(b.text)}</h3>`;

const codeExample = (b) => `<section class="card">
  <div class="between"><div class="fine">${b.lang_label || b.lang || ''}</div></div>
  <div class="editorwrap ro">
    ${b.numbered !== false ? `<pre class="gutter" aria-hidden="true">${(b.lines || []).map((_, n) => n + 1).join('\n')}</pre>` : ''}
    <pre class="editor ro-code" dir="ltr">${(b.lines || []).join('\n').replace(/</g, '&lt;')}</pre>
  </div>
</section>`;

const inlineQuestion = (b, i) => `<section class="card iq" data-iq="${i}">
  ${b.story_frame ? `<div class="fine" style="color:var(--ink-2)">${b.story_frame}</div>` : ''}
  <p class="sub" style="font-weight:700;color:var(--ink)">${b.prompt}</p>
  <div class="stack" style="gap:10px;margin-top:12px">
    ${(b.choices || []).map((c, ci) => `<label class="iqchoice"><input type="radio" name="iq${i}" data-c="${ci}" /><span>${c.text}</span></label>`).join('')}
  </div>
  <div class="out iqout" style="display:none"></div>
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


// ---------- مدرّس ذكي: اسأل رفيق ----------
let aiMsgs = [];      // { role, content }
let aiBusy = false;

const aiEsc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// شرح عربي + كود: البلوكات المنفصلة تتعرض LTR بخط mono، والكود داخل الشرح inline
const aiInline = (t) => mix(String(t)).replace(/`([^`]+)`/g, '<code dir="ltr" style="font-family:var(--font-mono);background:var(--lilac);padding:1px 6px;border-radius:6px;font-size:.92em">$1</code>').replace(/`/g, '');
const aiText = (t) => {
  const src = String(t || '');
  const out = [];
  const re = /```([a-z]*)\n?([\s\S]*?)```/g;
  let last = 0, m;
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) out.push(aiInline(src.slice(last, m.index)));
    const code = m[2].replace(/\s+$/, '');
    out.push(`<pre dir="ltr" style="margin:10px 0;padding:12px 14px;border-radius:12px;background:var(--ink);color:var(--paper);font-family:var(--font-mono);font-size:13px;line-height:1.7;overflow-x:auto;text-align:left">${aiEsc(code)}</pre>`);
    last = re.lastIndex;
  }
  if (last < src.length) out.push(aiInline(src.slice(last)));
  return out.join('');
};

const aiBubble = (m) => `<div class="dialog ${m.role === 'assistant' ? 'teacher' : 'learner'}" data-state="${m.role === 'assistant' ? 'explain' : 'ask'}">
  ${character(m.role === 'assistant' ? 'rafiq' : 'lloyd', m.role === 'assistant' ? 'explain' : 'ask', 64)}
  <div class="bubble ${m.role === 'assistant' ? 'b-teacher' : 'b-learner'}">${aiText(m.content)}</div>
</div>`;

const aiPanel = () => `<section class="card" id="aiPanel" style="margin-top:18px">
  <div class="between"><div class="fine">مدرّسك رفيق</div>${chip(signedIn() ? 'متصل' : 'محتاج تسجيل دخول')}</div>
  <p class="sub" style="margin-top:10px">اسأل أي حاجة في الدرس — رفيق بيرد بالعربي وبيشرح بالكود.</p>
  <div class="stack" id="aiThread" style="gap:12px;margin-top:14px">
    ${aiMsgs.length ? aiMsgs.map(aiBubble).join('') : '<p class="fine">مفيش أسئلة لسه.</p>'}
  </div>
  ${signedIn()
    ? `<div style="display:flex;gap:10px;margin-top:14px;align-items:stretch;width:100%">
         <input id="aiQ" class="input" placeholder="اكتب سؤالك…" style="flex:1 1 auto;min-width:0;width:100%;padding:14px;border:var(--line);border-radius:12px;background:var(--paper);font:inherit;color:var(--ink)" />
         <button class="btn btn-yolk" id="aiSend" style="height:56px;flex:0 0 auto;padding-inline:20px">اسأل</button>
       </div>
       <p class="fine" id="aiState" style="margin-top:10px"></p>`
    : `<div style="margin-top:14px"><a class="btn btn-primary" href="#/auth" style="width:100%">سجّل دخول عشان تسأل رفيق</a></div>`}
</section>`;

export const render = () => {
  const l = state.lesson;
  if (!l) return `<main class="wrap"><section class="section"><div class="card" style="text-align:center;max-width:520px;margin-inline:auto">
      <div class="fine">مفيش درس مفتوح</div><h3 style="margin-top:10px">اختار مسارك الأول</h3>
      <div style="margin-top:20px"><a class="btn btn-primary" href="#/paths" style="width:100%">شوف المسارات</a></div></div></section></main>`;
  const bs = blocks(l);
  const sibs = state.chapterLessons || [];
  const at = sibs.findIndex(x => x.id === l.id);
  const prev = at > 0 ? sibs[at - 1] : null;
  const next = at >= 0 && at < sibs.length - 1 ? sibs[at + 1] : null;
  if (!bs.length) return `<main class="wrap"><section class="section"><div class="card" style="text-align:center;max-width:520px;margin-inline:auto">
      <div class="fine">${l.title}</div><h3 style="margin-top:10px">الدرس لسه بيتجهّز</h3>
      <div style="margin-top:20px"><a class="btn btn-primary" href="#/paths" style="width:100%">رجوع للمسارات</a></div></div></section></main>`;
  return `<main class="wrap"><section class="section lecture">
    <div class="between"><div class="fine">${l.title}</div><div class="row" style="gap:10px">${chip(minutesLabel(l.minutes))}</div></div>
    <div class="stack" style="gap:18px;margin-top:20px">
      ${(() => { let exN = 0; return bs.map((b, i) => {
        const t = b.type || b.kind;
        return t === 'objectives' || t === 'goals' ? goals(b)
          : t === 'dialogue' ? bubble(b)
          : t === 'exercise' ? exercise(b, exN++)
          : t === 'subheading' ? subheading(b)
          : t === 'code_example' ? codeExample(b)
          : t === 'inline_question' ? inlineQuestion(b, i)
          : t === 'figure' || t === 'image' ? imageBlock(b)
          : t === 'checklist' ? checklist(b)
          : '';
      }).join(''); })()}
    </div>
    ${aiPanel()}
    <div class="row" style="gap:12px;margin-top:24px;flex-wrap:wrap">
      ${prev ? `<a class="btn btn-ghost" href="#/lesson/${prev.id}">الدرس السابق</a>` : `<a class="btn btn-ghost" href="#/paths">كل المسارات</a>`}
      ${next ? `<a class="btn btn-primary" href="#/lesson/${next.id}" style="flex:1">الدرس التالي</a>`
             : `<a class="btn btn-primary" href="#/exam" style="flex:1">اختبار الفصل</a>`}
    </div>
  </section></main>`;
};

export const load = async (params) => {
  const id = params && params[0];
  try {
    state.lesson = id ? (await contentApi.lesson(id)).lesson : (state.lessons || [])[0] || null;
  } catch { state.lesson = null; }
  if (state.lesson) {
    try {
      const { lessons } = await contentApi.lessons(state.lesson.path_id);
      state.chapterLessons = lessons;
    } catch { state.chapterLessons = []; }
  }
};

export const mount = (root) => { lessonStart = Date.now(); credited = false; return bind(root); };


function bind(root) {
  // مدرّس ذكي
  const panel = root.querySelector('#aiPanel');
  if (panel && signedIn()) {
    const q = root.querySelector('#aiQ');
    const send = root.querySelector('#aiSend');
    const thread = root.querySelector('#aiThread');
    const note = root.querySelector('#aiState');
    if (!aiMsgs.length) {
      aiApi.history(state.lesson.id).then(r => {
        const list = (r.messages || r.history || []).slice(-12);
        if (list.length) {
          aiMsgs = list.map(m => ({ role: m.role, content: m.content }));
          thread.innerHTML = aiMsgs.map(aiBubble).join('');
        }
      }).catch(() => {});
    }
    const ask = async () => {
      const text = (q.value || '').trim();
      if (aiBusy) return;
      if (!text) { note.textContent = 'اكتب سؤالك الأول.'; q.focus(); return; }
      aiBusy = true;
      q.value = '';
      aiMsgs.push({ role: 'user', content: text });
      thread.innerHTML = aiMsgs.map(aiBubble).join('');
      note.textContent = 'رفيق بيكتب…';
      send.disabled = true;
      try {
        const r = await aiApi.ask(text, state.lesson.id);
        aiMsgs.push({ role: 'assistant', content: r.answer || r.text || 'مفيش رد.' });
        note.textContent = '';
      } catch (e) {
        note.textContent = (e && e.message) || 'رفيق مش قادر يرد دلوقتي — جرّب تاني.';
      }
      thread.innerHTML = aiMsgs.map(aiBubble).join('');
      send.disabled = false;
      aiBusy = false;
      thread.lastElementChild && thread.lastElementChild.scrollIntoView({ block: 'nearest' });
    };
    send.onclick = ask;
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
  }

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
        if (lang === 'html') {
          out.className = 'out ok';
          out.textContent = '';
          out.insertAdjacentHTML('beforeend', `<iframe class="preview" sandbox="allow-same-origin" srcdoc="${ta.value.replace(/"/g, '&quot;')}"></iframe>`);
          return;
        }
        if (lang === 'python') {
          runPython(ta.value, out, card.querySelector('.run'));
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
  // سؤال داخل الدرس: بيصحح ويشرح
  root.querySelectorAll('.iq').forEach(card => {
    const idx = Number(card.dataset.iq);
    const block = (blocks(state.lesson) || [])[idx] || {};
    const out = card.querySelector('.iqout');
    card.querySelectorAll('.iqchoice input').forEach(inp => {
      inp.onchange = () => {
        const ci = Number(inp.dataset.c);
        const ch = (block.choices || [])[ci] || {};
        const ok = ch.correct === true;
        out.style.display = 'block';
        out.className = 'out iqout ' + (ok ? 'ok' : 'err');
        out.textContent = ok
          ? 'صح — ' + (ch.why || 'الإجابة صحيحة.')
          : 'مش صح. فكّر تاني: ' + (ch.why || 'راجع الشرح فوق.');
      };
    });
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
      if (signedIn() && state.lesson) {
        try { await completeLesson(state.lesson.id, { step: blocks(state.lesson).length, score: 100 }); } catch {}
        try { await addMinutes(Math.max(1, Math.round((Date.now() - lessonStart) / 60000))); } catch {}
        credited = true;
      }
      location.hash = '#/exam';
    };
  }
}

// ---------- مشغّل بايثون (Pyodide) — بيتحمّل أول مرة بس وبعدها بيفضل جاهز ----------
const PY_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.28.0/full/';
let pyPromise = null;

function loadPyodideOnce() {
  if (!pyPromise) {
    pyPromise = import(`${PY_BASE}pyodide.mjs`)
      .then((m) => m.loadPyodide({ indexURL: PY_BASE }))
      .catch((e) => { pyPromise = null; throw e; });
  }
  return pyPromise;
}

const PY_WRAP = `
import sys, io, traceback
_buf = io.StringIO()
_old = sys.stdout
sys.stdout = _buf
try:
    exec(compile(__user_code, '<exercise>', 'exec'), {'__name__': '__main__'})
except Exception:
    _tb = traceback.format_exc().strip().splitlines()
    print('خطأ: ' + (_tb[-1] if _tb else 'مشكلة في الكود'))
finally:
    sys.stdout = _old
_buf.getvalue()
`;

async function runPython(code, out, btn) {
  out.className = 'out';
  out.textContent = pyPromise ? 'بشغّل الكود…' : 'بجهّز مشغّل بايثون… أول مرة بس، وبعدها بيفضل جاهز.';
  if (btn) btn.disabled = true;
  const t0 = performance.now();
  try {
    const py = await loadPyodideOnce();
    out.textContent = 'بشغّل الكود…';
    py.globals.set('__user_code', code);
    const res = String(py.runPython(PY_WRAP) || '').trim();
    const bad = res.startsWith('خطأ:');
    out.className = bad ? 'out err' : 'out ok';
    out.textContent = res || '(مفيش مخرجات — جرّب تطبع حاجة بـ print)';
    out.dataset.ms = String(Math.round(performance.now() - t0));
  } catch (e) {
    out.className = 'out err';
    out.textContent = 'مش قادر أشغّل مشغّل بايثون دلوقتي (محتاج إنترنت أول مرة). جرّب تاني بعد شوية.';
  } finally {
    if (btn) btn.disabled = false;
  }
}
