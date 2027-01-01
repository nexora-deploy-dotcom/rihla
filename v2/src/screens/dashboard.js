import { ticket, bar, chip, btn, ar, minutesLabel, lessonsLabel } from '../ui/primitives.js?v=70';
// جمع «دروس مكتملة» بصيغة عربية صح — محليًا عشان ما نعتمدش على تصدير جديد في primitives
const doneLabel = (n) => n === 1 ? 'درس واحد مكتمل' : n === 2 ? 'درسان مكتملان' : n <= 10 ? `${ar(n)} دروس مكتملة` : `${ar(n)} درسًا مكتملًا`;
import { state, todayMinutes } from '../state.js?v=70';
import { session, contentApi } from '../api.js?v=70';

// المسار اللي الطالب اختاره في الـonboarding (لو مفيش، JavaScript افتراضي)
const chosenPath = () => {
  try { const d = JSON.parse(localStorage.getItem('rihla:onboarding') || '{}'); return d.path || 'javascript'; }
  catch { return 'javascript'; }
};

const week = () => {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const row = (state.minutes || []).find(m => m.day === key);
    out.push({ key, label: ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'][d.getDay()], min: row ? Number(row.minutes) : 0, today: i === 0 });
  }
  return out;
};

export const render = () => {
  const user = session.user;
  const totals = state.totals || { xp: 0, lessons_done: 0 };
  const today = todayMinutes();
  const goal = 30;
  const pct = Math.min(100, Math.round(today / goal * 100));
  const firstRun = totals.lessons_done === 0;
  const next = state.nextLesson || (state.lessons || [])[0];
  const w = week();
  const max = Math.max(30, ...w.map(d => d.min));

  return `<main class="wrap"><section class="section">
    <div>
      <div class="fine">${user ? 'حسابك' : 'زائر'}</div>
      <h1 class="section-type" style="margin-top:8px">${user && user.name ? `أهلًا يا ${user.name}` : 'أهلًا بيك'}</h1>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:14px">
        ${chip(`${ar(totals.xp)} XP`, 'yolk')}
        ${chip(totals.lessons_done ? doneLabel(totals.lessons_done) : 'لسه ما بدأتش')}
      </div>
    </div>

    ${!user ? `<div class="card" style="margin-top:20px;display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <span style="flex:1;min-width:220px;font-weight:700">تقدّمك مش محفوظ لأنك مش مسجّل دخول.</span>
        <a class="btn btn-primary" href="#/auth">سجّل دخول</a></div>` : ''}

    <div class="grid-2" style="margin-top:24px">
      ${firstRun
        ? ticket({ head: 'أول خطوة', title: next ? next.title : 'ابدأ بمسار Python', meta: next ? `الأساسيات · ${minutesLabel(next.minutes)}` : 'اختار مسارك الأول', code: 'RHL-FIRST-01', cut: '58%' })
        : next
          ? ticket({ head: 'كمّل من حيث وقفت', title: next.title, meta: `${minutesLabel(next.minutes)} · الدرس ${ar(next.position)}`, code: 'RHL-NEXT', cut: '58%' })
          : ticket({ head: 'خلصت المسارات كلها', title: 'جرّب الاختبارات واجمع الماسات', meta: 'اختبار لكل مسار — وأفضل نتيجة بتتحفظ', code: 'RHL-ALL', cut: '58%' })}
      <div class="card">
        <h3>هدف النهاردة</h3>
        <p class="sub">${ar(today)} من ${ar(goal)} دقيقة</p>
        <div style="margin-top:18px">${bar(pct)}</div>
        <div class="row" style="gap:10px;margin-top:16px">${chip(ar(pct) + '٪', pct >= 100 ? 'yolk' : '')}</div>
        <div style="margin-top:22px">${next ? `<a class="btn btn-primary" href="#/lesson/${next.id}" style="width:100%">${firstRun ? 'ابدأ أول درس' : 'كمّل الدرس'}</a>` : ''}</div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:24px">
      <div class="card">
        <h3>نشاط الأسبوع</h3>
        <div class="week">
          ${w.map(d => `<div class="d ${d.today ? 'today' : ''}"><i data-h="${Math.round(d.min / max * 100)}"></i><span>${d.label}</span></div>`).join('')}
        </div>
        <p class="sub" style="margin-top:12px">${minutesLabel(w.reduce((a, b) => a + b.min, 0))} تعلّم هذا الأسبوع</p>
      </div>
      <div class="card">
        <h3>الخطوة الجاية</h3>
        <ul class="list" style="margin-top:14px">
          ${firstRun ? `<li><b>١</b><span>افتح درس <b>${next ? next.title : 'المتغيرات'}</b></span></li>
                       <li><b>٢</b><span>اكتب أول سطر كود في المحرر</span></li>
                       <li><b>٣</b><span>اختبار قصير ← +٤٠ XP</span></li>`
                    : `<li><b>١</b><span>خلّص <b>${next ? next.title : 'الدرس الجاي'}</b></span></li>
                       <li><b>٢</b><span>جرّب التمرين في المحرر</span></li>
                       <li><b>٣</b><span>اختبار الدرس ← +٤٠ XP</span></li>`}
        </ul>
        <div style="margin-top:18px">${next ? `<a class="btn btn-yolk" href="#/lesson/${next.id}" style="width:100%">يلا بينا</a>` : ''}</div>
      </div>
    </div>
  </section></main>`;
};

// الدرس الجاي = أول درس مش مكتمل في المسار المختار (مش أول درس دايمًا)
export const load = async () => {
  const pid = chosenPath();
  try {
    const { lessons } = await contentApi.lessons(pid);
    if (Array.isArray(lessons) && lessons.length) state.lessons = lessons;
  } catch {}
  const done = new Set((state.progress || []).filter(p => p.done).map(p => p.lesson_id));
  const list = state.lessons || [];
  // أول درس مش مكتمل في المسار المختار
  let next = list.find(l => !done.has(l.id)) || null;
  // المسار خلص؟ دوّر على أول درس مش مكتمل في أي مسار تاني (بدل ما نرجع لأول درس مكتمل)
  if (!next) {
    for (const p of (state.paths || [])) {
      if (p.id === pid) continue;
      try {
        const { lessons } = await contentApi.lessons(p.id);
        const cand = (lessons || []).find(l => !done.has(l.id));
        if (cand) { next = cand; break; }
      } catch {}
    }
  }
  state.nextLesson = next;
};

export const mount = () => {
  document.querySelectorAll('.week .d i').forEach((el, i) => setTimeout(() => el.style.height = (el.dataset.h || 0) + '%', 80 + i * 60));
};
