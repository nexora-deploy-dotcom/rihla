// محرر الدروس — تعديل العنوان والدقايق وبلوكات الدرس من غير كود.
// الحفظ بيستخدم PATCH /api/lessons/:id (متاح للأدوار الإدارية بس).
import { chip, ar, mix } from '../ui/primitives.js?v=70';
import { character } from '../ui/characters.js?v=70';
import { session } from '../api.js?v=70';
import { contentApi } from '../api.js?v=70';

const TYPES = [
  ['dialogue', 'حوار'],
  ['goals', 'أهداف الدرس'],
  ['subheading', 'عنوان فرعي'],
  ['exercise', 'تمرين كود'],
  ['code_example', 'مثال كود'],
  ['inline_question', 'سؤال سريع'],
  ['checklist', 'قائمة تحقق']
];

const STATES = ['listen', 'explain', 'encourage', 'celebrate', 'excited', 'think', 'confused', 'correct', 'shocked', 'laugh', 'wink', 'surprised', 'proud', 'bored', 'letsgo', 'measure', 'agree', 'warn', 'ask', 'goodbye'];

let draft = null;      // { id, title, minutes, blocks: [...] }
let paths = [];        // للاختيار
let status = '';       // '' | 'saving' | 'saved' | 'error'
let errorText = '';
let preview = false;
let touched = false;   // فيه تعديل من المستخدم من آخر تحميل/حفظ
let undo = null;       // آخر خطوة (حذف/ترتيب) للتراجع
let guardsOn = false;  // حماية من الخروج بتغييرات مش محفوظة

const isAdmin = () => {
  const role = (session.user && session.user.role) || '';
  return role === 'admin' || role === 'teacher';
};

const empty = (title, body, cta, href) => `<main class="wrap"><section class="section">
  <div class="card" style="text-align:center;max-width:560px;margin-inline:auto">
    <div class="fine">محرر الدروس</div>
    <h2 style="margin-top:10px">${title}</h2>
    <p class="sub" style="margin-top:12px">${body}</p>
    ${cta ? `<div style="margin-top:20px"><a class="btn btn-primary" href="${href}" style="width:100%">${cta}</a></div>` : ''}
  </div></section></main>`;

// ---------- أدوات صغيرة ----------
const linesToArray = (t) => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
const ta = (bi, f, value, rows = 3, label = '') => `
  <label class="field" style="display:block;margin-top:12px">
    ${label ? `<span class="fine" style="display:block;margin-bottom:6px">${label}</span>` : ''}
    <textarea class="input" data-bi="${bi}" data-f="${f}" rows="${rows}" spellcheck="false"
      style="width:100%;padding:12px 14px;border:var(--line);border-radius:12px;background:var(--paper);font:inherit;color:var(--ink)">${String(value || '').replace(/</g, '&lt;')}</textarea>
  </label>`;

const inp = (bi, f, value, label = '', type = 'text') => `
  <label class="field" style="display:block;margin-top:12px">
    ${label ? `<span class="fine" style="display:block;margin-bottom:6px">${label}</span>` : ''}
    <input class="input" type="${type}" data-bi="${bi}" data-f="${f}" value="${String(value || '').replace(/"/g, '&quot;')}"
      style="width:100%;padding:12px 14px;border:var(--line);border-radius:12px;background:var(--paper);font:inherit;color:var(--ink)" />
  </label>`;

const sel = (bi, f, value, options, label = '') => `
  <label class="field" style="display:block;margin-top:12px">
    ${label ? `<span class="fine" style="display:block;margin-bottom:6px">${label}</span>` : ''}
    <select class="input" data-bi="${bi}" data-f="${f}"
      style="width:100%;padding:12px 14px;border:var(--line);border-radius:12px;background:var(--paper);font:inherit;color:var(--ink)">
      ${options.map(([v, t]) => `<option value="${v}" ${String(value) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}
    </select>
  </label>`;

// ---------- رسم بلوك واحد في المحرر ----------
function blockFields(b, bi) {
  const t = b.type;
  if (t === 'dialogue') {
    return sel(bi, 'speaker', b.speaker || 'teacher', [['teacher', 'رفيق (المعلّم)'], ['learner', 'لويد (المتعلّم)']], 'المتحدث')
      + sel(bi, 'state', b.state || 'explain', STATES.map(s => [s, s]), 'الحالة/التعبير')
      + ta(bi, 'text', b.text, 3, 'نص الفقرة');
  }
  if (t === 'goals') {
    return inp(bi, 'title', b.title || 'ما ستتعلمه في هذا الدرس', 'العنوان')
      + ta(bi, 'itemsText', (b.items || b.points || []).join('\n'), 4, 'البنود — كل بند في سطر');
  }
  if (t === 'subheading') return inp(bi, 'text', b.text, 'نص العنوان');
  if (t === 'exercise') {
    return inp(bi, 'title', b.title || 'هيا نجرّب!', 'عنوان التمرين')
      + inp(bi, 'task', b.task || b.instruction || '', 'المطلوب (سطر واحد)')
      + ta(bi, 'instructionsText', (b.instructions || []).join('\n'), 4, 'الخطوات — كل خطوة في سطر')
      + ta(bi, 'starter_code', b.starter_code || b.start || '', 4, 'كود البداية')
      + inp(bi, 'expected', b.expected || '', 'المخرجات المتوقعة (للمقارنة)');
  }
  if (t === 'code_example') {
    return inp(bi, 'lang', b.lang || 'python', 'اللغة')
      + ta(bi, 'linesText', (b.lines || []).join('\n'), 5, 'الكود — كل سطر في سطر');
  }
  if (t === 'inline_question') {
    return inp(bi, 'prompt', b.prompt || '', 'السؤال')
      + ta(bi, 'choicesText', (b.choices || []).map(c => `${c.text}${c.correct ? ' | صح' : ''}`).join('\n'), 4, 'الاختيارات — اكتب «| صح» بعد الاختيار الصحيح');
  }
  if (t === 'checklist') {
    return ta(bi, 'itemsText', (b.items || []).join('\n'), 4, 'النقاط — كل نقطة في سطر');
  }
  return '';
}

function blockCard(b, bi) {
  return `<section class="card" style="margin-top:16px" data-block="${bi}">
    <div class="between" style="gap:8px;align-items:center;flex-wrap:nowrap">
      <div class="fine">بلوك ${ar(bi + 1)}</div>
      <div class="row" style="gap:6px;flex-wrap:nowrap">
        <button class="btn btn-ghost" data-act="up" data-bi="${bi}" style="padding:6px 12px;height:36px" ${bi === 0 ? 'disabled' : ''} aria-label="طلّع">↑</button>
        <button class="btn btn-ghost" data-act="down" data-bi="${bi}" style="padding:6px 12px;height:36px" ${bi === draft.blocks.length - 1 ? 'disabled' : ''} aria-label="نزّل">↓</button>
        <button class="btn btn-ghost" data-act="del" data-bi="${bi}" style="padding:6px 12px;height:36px;color:var(--bad)">حذف</button>
      </div>
    </div>
    ${sel(bi, 'type', b.type, TYPES, 'النوع')}
    ${blockFields(b, bi)}
  </section>`;
}

// ---------- معاينة ----------
function previewBlock(b) {
  const t = b.type;
  if (t === 'dialogue') {
    const teacher = (b.speaker || 'teacher') === 'teacher';
    return `<div class="dialog ${teacher ? 'teacher' : 'learner'}" data-state="${b.state || 'explain'}">
      ${character(teacher ? 'rafiq' : 'lloyd', b.state || 'explain', 70)}
      <div class="bubble ${teacher ? 'b-teacher' : 'b-learner'}">${mix(b.text || '')}</div>
    </div>`;
  }
  if (t === 'subheading') return `<h3 class="subhead">${mix(b.text || '')}</h3>`;
  if (t === 'goals') return `<section class="card goals"><div class="fine">${b.title || 'ما ستتعلمه في هذا الدرس'}</div>
    <ul class="list" style="margin-top:12px">${(b.items || []).map(p => `<li><b>•</b><span>${mix(p)}</span></li>`).join('')}</ul></section>`;
  if (t === 'checklist') return `<section class="card"><div class="fine">تحقق من النقاط الأساسية</div>
    <div class="stack" style="gap:8px;margin-top:12px">${(b.items || []).map(it => `<label class="checkrow"><input type="checkbox" /><span>${mix(it)}</span></label>`).join('')}</div></section>`;
  if (t === 'code_example') return `<section class="card"><div class="fine">${b.lang || ''}</div>
    <pre class="example" style="margin-top:10px">${(b.lines || []).join('\n').replace(/</g, '&lt;')}</pre></section>`;
  if (t === 'inline_question') return `<section class="card"><p class="sub" style="font-weight:700;color:var(--ink)">${mix(b.prompt || '')}</p>
    <div class="stack" style="gap:8px;margin-top:10px">${(b.choices || []).map(c => `<label class="iqchoice"><input type="radio" name="pv" /><span>${mix(c.text)}</span></label>`).join('')}</div></section>`;
  if (t === 'exercise') return `<section class="card"><div class="exbar"><span class="exbadge">${ar(1)}</span><span class="exlabel">${b.title || 'هيا نجرّب!'}</span></div>
    <p class="sub" style="margin-top:12px;font-weight:700;color:var(--ink)">${mix(b.task || '')}</p>
    <pre class="example" style="margin-top:10px">${String(b.starter_code || '').replace(/</g, '&lt;')}</pre></section>`;
  return '';
}

// ---------- شاشات ----------
function picker() {
  const rows = paths.map(p => {
    const ls = (p.lessons || []).map(l => `<li style="margin-top:10px">
        <a class="btn btn-ghost" href="#/editor/${l.id}" style="width:100%;justify-content:space-between">
          <span>${l.title}</span><span class="fine">${ar(l.minutes || 0)} دقيقة</span></a></li>`).join('');
    return `<section class="card" style="margin-top:16px">
      <div class="between"><div class="fine">${p.name}</div><span class="chip">${ar((p.lessons || []).length)} دروس</span></div>
      <ul style="list-style:none;padding:0;margin:0">${ls || '<li class="sub" style="margin-top:10px">مفيش دروس في المسار ده لسه.</li>'}</ul>
    </section>`;
  }).join('');
  return `<main class="wrap"><section class="section">
    <div class="fine">محرر الدروس</div>
    <h1 class="section-type" style="margin-top:10px">اختار درس تعدّله</h1>
    <p class="sub" style="margin-top:10px">كل تعديل بيتحفظ في الداتابيز على طول، والمنصة بتقرأ من نفس المكان.</p>
    ${rows || `<section class="card" style="margin-top:16px"><p class="sub">${session.token ? (isAdmin() ? 'بنجهّز المسارات…' : 'الحساب ده مش أدمن — المحرر للأدمن والمعلّم بس.') : 'سجّل دخول بحساب أدمن عشان تعدّل الدروس.'}</p></section>`}
  </section></main>`;
}

export const render = () => {
  if (!session.token) return empty('المحرر محتاج تسجيل دخول', 'التعديل بيتم على محتوى المنصة الحقيقي، فمحتاج حساب أول.', 'سجّل دخول', '#/auth');
  if (!isAdmin()) return empty('المحرر للحسابات الإدارية', 'حسابك طالب، فتعديل المحتوى مش متاح. لو محتاج صلاحية التعديل، لازم الحساب يتحوّل لدور إداري.', 'رجوع للرئيسية', '#/dashboard');
  if (!draft) return picker();

  const blocksHtml = draft.blocks.map((b, i) => blockCard(b, i)).join('');
  const previewHtml = preview ? `<section class="card" style="margin-top:20px">
      <div class="fine">معاينة</div>
      <div class="stack" style="gap:16px;margin-top:14px">${draft.blocks.map(previewBlock).join('')}</div>
    </section>` : '';

  return `<main class="wrap"><section class="section">
    <div class="between" style="flex-wrap:wrap;gap:10px">
      <div><div class="fine">محرر الدرس</div><h1 class="section-type" style="margin-top:8px">${draft.title || 'درس بدون عنوان'}</h1></div>
      <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap">
        <span id="dirtyHost">${isDirty() ? chip('تغييرات مش محفوظة', 'lilac') : ''}</span>
        ${undo ? '<button class="btn btn-ghost" id="undo">تراجع</button>' : ''}
        <button class="btn btn-ghost" id="togglePreview">${preview ? 'إخفاء المعاينة' : 'معاينة'}</button>
        <button class="btn btn-primary" id="save" ${isDirty() ? '' : 'aria-disabled="true" style="opacity:.55"'}>احفظ التعديلات</button>
      </div>
    </div>
    ${status === 'saved' ? '<p class="fine" style="margin-top:12px;color:var(--ink-2)">اتحفظ ✓</p>' : ''}
    ${status === 'error' ? `<p class="fine" id="edErr" style="margin-top:12px;color:var(--bad)">${errorText || 'الحفظ فشل — جرّب تاني.'}</p>` : ''}
    ${status === 'saving' ? '<p class="fine" style="margin-top:12px">بيحفظ…</p>' : ''}
    ${status === 'nochange' ? '<p class="fine" style="margin-top:12px;color:var(--ink-2)">مفيش تغييرات لسه — عدّل حاجة الأول.</p>' : ''}

    <section class="card" style="margin-top:18px">
      <div class="fine">بيانات الدرس</div>
      ${inp(-1, 'title', draft.title, 'العنوان')}
      ${inp(-1, 'minutes', draft.minutes, 'المدة بالدقايق', 'number')}
    </section>

    <div class="between" style="margin-top:22px"><div class="fine">البلوكات (${ar(draft.blocks.length)})</div></div>
    ${blocksHtml || '<section class="card" style="margin-top:16px"><p class="sub">مفيش بلوكات — ضيف أول واحد من تحت.</p></section>'}

    <section class="card" style="margin-top:18px">
      <div class="fine">أضف بلوك</div>
      <div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap">
        ${TYPES.map(([v, t]) => `<button class="btn btn-ghost" data-add="${v}" style="padding:10px 14px">${t}</button>`).join('')}
      </div>
    </section>
    ${previewHtml}
  </section></main>`;
};

const snapshot = () => (draft ? JSON.stringify({
  title: draft.title, minutes: Number(draft.minutes) || 0, blocks: draft.blocks.map(b => toContent(canon(b)))
}) : '');
// «متغيّر» = المستخدم عدّل حاجة فعليًا من آخر تحميل/حفظ. علم صريح بدل مقارنة JSON
// (المقارنة كانت بتطلع كدابة بعد قراءة القيم من الحقول).
const isDirty = () => touched;

// تحقق قبل الحفظ: أخطاء واضحة بالعربي بدل ما يتحفظ درس مكسور
function validate() {
  if (!String(draft.title || '').trim()) return 'الدرس محتاج عنوان.';
  if (!draft.blocks.length) return 'الدرس لازم يكون فيه بلوك واحد على الأقل.';
  const emptyDialogue = draft.blocks.some(b => b.type === 'dialogue' && !String(b.text || '').trim());
  if (emptyDialogue) return 'في بلوك حوار من غير نص — اكتبه أو احذف البلوك.';
  const badQuestion = draft.blocks.some(b => b.type === 'inline_question' &&
    !(toContent(b).choices || []).some(c => c.correct));
  if (badQuestion) return 'في سؤال سريع من غير اختيار صحيح — علّم الصح بكتابة «| صح» بعده.';
  return '';
}

const newBlock = (type) => {
  if (type === 'dialogue') return { type, speaker: 'teacher', state: 'explain', text: '' };
  if (type === 'goals') return { type, title: 'ما ستتعلمه في هذا الدرس', items: [] };
  if (type === 'subheading') return { type, text: '' };
  if (type === 'exercise') return { type, title: 'هيا نجرّب!', task: '', instructions: [], starter_code: '', expected: '' };
  if (type === 'code_example') return { type, lang: 'python', lines: [] };
  if (type === 'inline_question') return { type, prompt: '', choices: [] };
  if (type === 'checklist') return { type, items: [] };
  return { type };
};

// شكل موحّد للبلوك: بيحوّل المفاتيح القديمة (start/instruction/points) للمفاتيح اللي المحرر بيستخدمها،
// عشان مقارنة «متغيّر / لسه متغيّر» متبقاش كدابة بعد قراءة القيم من الحقول.
function canon(b) {
  const o = { ...b };
  if (o.type === 'exercise') {
    o.starter_code = o.starter_code !== undefined ? o.starter_code : (o.start || '');
    if (o.task === undefined) o.task = o.instruction || '';
    delete o.start; delete o.instruction;
  }
  if (o.type === 'goals') {
    o.items = Array.isArray(o.items) ? o.items : (Array.isArray(o.points) ? o.points : []);
    delete o.points;
  }
  if (o.type === 'inline_question' && Array.isArray(o.choices)) {
    o.choices = o.choices.map(c => ({ text: String(c.text || ''), correct: !!c.correct }));
  }
  return o;
}

// تحويل بلوك المحرر لشكل المحتوى النهائي
function toContent(b) {
  const out = { ...b };
  if (b.itemsText !== undefined) out.items = linesToArray(b.itemsText);
  if (b.instructionsText !== undefined) out.instructions = linesToArray(b.instructionsText);
  if (b.linesText !== undefined) out.lines = String(b.linesText || '').split('\n');
  if (b.choicesText !== undefined) {
    out.choices = linesToArray(b.choicesText).map(line => {
      const parts = line.split('|');
      return { text: parts[0].trim(), correct: /صح/.test(parts[1] || '') };
    });
  }
  delete out.itemsText; delete out.instructionsText; delete out.linesText; delete out.choicesText;
  return out;
}

export const load = async (params) => {
  const id = params && params[0];
  status = ''; errorText = '';
  if (!id) { draft = null; paths = []; preview = false; return; }
  try {
    const r = await contentApi.lesson(id);
    const l = r.lesson;
    draft = {
      id: l.id,
      title: l.title || '',
      minutes: l.minutes || 8,
      blocks: (Array.isArray(l.body && l.body.blocks) ? l.body.blocks : []).map(b => canon({ ...b }))
    };
    touched = false;
    undo = null;
  } catch (e) {
    draft = null;
    errorText = 'الدرس مش موجود أو مش متاح لحسابك.';
  }
};

const bind = (root, params) => {
  const sync = (target) => {
    const bi = Number(target.getAttribute('data-bi'));
    const f = target.getAttribute('data-f');
    const val = target.value;
    if (bi < 0) { draft[f] = f === 'minutes' ? Number(val) : val; return; }
    draft.blocks[bi][f] = val;
  };

  const clearError = () => {
    if (status !== 'error') return;
    status = ''; errorText = '';
    const el = root.querySelector('#edErr');
    if (el) el.remove();
  };

  // بعد أي كتابة: نحدّث زر الحفظ والشيب في نفس المكان (من غير إعادة رسم تفقد التركيز)
  const refreshHeader = () => {
    const save = root.querySelector('#save');
    if (save) save.disabled = !isDirty();
    const host = root.querySelector('#dirtyHost');
    if (host) host.innerHTML = isDirty() ? chip('تغييرات مش محفوظة', 'lilac') : '';
  };

  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-f]')) { sync(t); touched = true; clearError(); refreshHeader(); }
  });

  root.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.matches('[data-f]')) return;
    const bi = Number(t.getAttribute('data-bi'));
    const f = t.getAttribute('data-f');
    if (bi >= 0 && f === 'type') {
      draft.blocks[bi] = newBlock(t.value);
      touched = true;
      rerender(root, params);
      return;
    }
    sync(t); touched = true; refreshHeader();
  });

  root.addEventListener('click', async (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      draft.blocks.push(newBlock(add.getAttribute('data-add')));
      touched = true;
      rerender(root, params);
      return;
    }
    const act = e.target.closest('[data-act]');
    if (act) {
      const bi = Number(act.getAttribute('data-bi'));
      const a = act.getAttribute('data-act');
      undo = { blocks: JSON.parse(JSON.stringify(draft.blocks)) };
      touched = true;
      if (a === 'del') draft.blocks.splice(bi, 1);
      if (a === 'up' && bi > 0) [draft.blocks[bi - 1], draft.blocks[bi]] = [draft.blocks[bi], draft.blocks[bi - 1]];
      if (a === 'down' && bi < draft.blocks.length - 1) [draft.blocks[bi + 1], draft.blocks[bi]] = [draft.blocks[bi], draft.blocks[bi + 1]];
      rerender(root, params);
      return;
    }
    if (e.target.closest('#undo')) {
      if (undo) { draft.blocks = undo.blocks; undo = null; touched = true; rerender(root, params); }
      return;
    }
    if (e.target.closest('#togglePreview')) {
      preview = !preview;
      rerender(root, params);
      return;
    }
    if (e.target.closest('#save')) {
      // نقرا القيم من الحقول نفسها وقت الحفظ — مش من الـstate اللي ممكن يتأخر
      root.querySelectorAll('[data-f]').forEach((el) => {
        const bi = Number(el.getAttribute('data-bi'));
        const f = el.getAttribute('data-f');
        const val = el.value;
        if (bi < 0) draft[f] = f === 'minutes' ? Number(val) : val;
        else if (draft.blocks[bi]) draft.blocks[bi][f] = val;
      });
      if (!isDirty()) {
        status = 'nochange';
        rerender(root, params);
        return;
      }
      const bad = validate();
      if (bad) { status = 'error'; errorText = bad; rerender(root, params); return; }
      status = 'saving'; errorText = '';
      rerender(root, params);
      try {
        const body = { blocks: draft.blocks.map(b => toContent(canon(b))) };
        await contentApi.updateLesson(draft.id, { title: draft.title, minutes: Number(draft.minutes) || 8, body });
        status = 'saved';
        touched = false;
        undo = null;
      } catch (err) {
        status = 'error';
        errorText = String((err && err.message) || '').slice(0, 140);
      }
      rerender(root, params);
    }
  });
};

export const mount = (root, params) => {
  if (!draft) {
    if (session.token && isAdmin()) {
      contentApi.paths({ all: true })
        .then(r => {
          paths = (r.paths || []).map(p => ({ ...p }));
          return Promise.all(paths.map(p => contentApi.lessons(p.id, { all: true })
            .then(lr => { p.lessons = lr.lessons || []; }).catch(() => { p.lessons = []; })));
        })
        .then(() => rerender(root, params))
        .catch(() => {});
    }
    return;
  }
  bind(root.querySelector('main') || root, params);
  if (!guardsOn) {
    guardsOn = true;
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a || !isDirty()) return;
      if (!window.confirm('فيه تغييرات مش محفوظة — تحب تسيب الصفحة؟')) {
        e.preventDefault(); e.stopPropagation();
      }
    }, true);
    window.addEventListener('beforeunload', (e) => {
      if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
    });
  }
};

function rerender(root, params) {
  const app = document.getElementById('app');
  const main = app.querySelector('main');
  if (!main) return;
  const holder = document.createElement('div');
  holder.innerHTML = render();
  const fresh = holder.querySelector('main');
  main.replaceWith(fresh);
  bind(fresh, params);
  window.scrollTo(0, window.scrollY);
}
