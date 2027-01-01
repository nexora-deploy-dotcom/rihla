// مكوّنات رحلة الأساسية — كل واحدة بترجّع HTML، ومفيش لون مكتوب بالإيد.
export const CSS = `
.card{
  background:var(--paper);color:var(--ink);
  border:var(--line);border-radius:var(--r-card);
  box-shadow:var(--shadow-card);padding:26px;
}
.card h3{font-size:var(--t-h);line-height:var(--lh-h);font-weight:var(--w-h);letter-spacing:var(--ls-h)}
.card .sub{color:var(--ink-2);font-size:var(--t-body);line-height:var(--lh-body);margin-top:10px}

.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  height:var(--h-btn);padding:0 22px;border-radius:var(--r-field);
  border:0;font-size:var(--t-btn);font-weight:var(--w-btn);
  font-family:var(--font-ar);letter-spacing:0;cursor:pointer;
  transition:transform var(--dur-btn) var(--ease-pane),box-shadow var(--dur-btn) var(--ease-pane);
  text-align:center;text-decoration:none;
}
.btn-primary{background:var(--violet);color:#FFFAF0;border:2px solid var(--ink);box-shadow:var(--shadow-btn)}
.btn-yolk{background:var(--yolk);color:var(--ink);border:2px solid var(--ink);box-shadow:var(--shadow-btn)}
.btn-ghost{
  background:var(--lilac);color:var(--ink);border-radius:var(--r-field);
  height:auto;padding:12px 18px;font-size:var(--t-label);font-weight:var(--w-label);border:var(--line);box-shadow:0 3px 0 rgba(27,21,51,.08);
}
.btn:hover{transform:translateY(-2px)}
.btn:active{transform:translateY(4px);box-shadow:0 0 0 var(--ink)}
.btn:focus-visible{outline:3px solid var(--violet);outline-offset:3px}
.btn[disabled]{opacity:.5;pointer-events:none}

.field{display:block}
.field>span{display:block;font-size:var(--t-label);line-height:var(--lh-label);font-weight:var(--w-label);margin-bottom:10px}
.field input{
  width:100%;height:var(--h-field);padding:0 20px;border:var(--line);
  border-radius:var(--r-field);background:var(--paper);color:var(--ink);
  font-size:var(--t-input);font-weight:var(--w-input);outline:none;
  transition:box-shadow var(--dur-btn) var(--ease-pane);
}
.field input::placeholder{color:var(--ink-2);opacity:.65}
.field input:focus{box-shadow:0 0 0 3px var(--lilac);border-color:var(--violet)}

.chip{
  display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;
  border:var(--line);background:var(--paper);color:var(--ink-2);
  font-size:12.5px;font-weight:700;
}
.chip.yolk{background:var(--yolk)}
.chip.lilac{background:var(--lilac)}

.steps{display:flex;align-items:center;gap:14px}
.step{
  width:36px;height:36px;border-radius:999px;border:var(--line);
  display:grid;place-items:center;background:var(--paper);color:var(--ink);
  font-weight:800;font-size:16px;
  transition:transform var(--dur-step) var(--ease-spring),background var(--dur-btn) linear;
}
.step.active{background:var(--violet);color:#fff;border-color:var(--violet)}
.step.done{background:var(--lilac);color:var(--violet)}
.steps .line{flex:1;height:2px;background:var(--line);opacity:1}

.bar{height:14px;border:var(--line);border-radius:999px;background:var(--paper);overflow:hidden}
.bar>i{display:block;height:100%;background:var(--violet);width:0;transition:width 600ms var(--ease-pane)}
`;

export const card = ({ title, sub = '', body = '' }) => `
  <section class="card">
    <h3>${title}</h3>
    ${sub ? `<p class="sub">${sub}</p>` : ''}
    ${body}
  </section>`;

export const btn = (label, variant = 'primary', tag = 'button') =>
  `<${tag} class="btn btn-${variant}">${label}</${tag}>`;

export const field = (label, { type = 'text', placeholder = '', value = '', name = '' } = {}) => `
  <label class="field"><span>${label}</span>
    <input type="${type}" placeholder="${placeholder}" ${value ? `value="${value}"` : ''} ${name ? `name="${name}"` : ''} />
  </label>`;

export const ar = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const plural = (n, one, two, few, many) => {
  if (n === 0) return many.replace('%n', ar(0));
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return few.replace('%n', ar(n));
  return many.replace('%n', ar(n));
};
export const lessonsLabel = (n) => plural(n, 'درس واحد', 'درسان', '%n دروس', '%n درسًا');
export const lessonsDoneLabel = (n) => plural(n, 'درس واحد مكتمل', 'درسان مكتملان', '%n دروس مكتملة', '%n درسًا مكتملًا');
export const minutesLabel = (n) => plural(n, 'دقيقة واحدة', 'دقيقتين', '%n دقايق', '%n دقيقة');

export const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;

export const steps = (n, active = 0, done = 0, { final = false } = {}) => `
  <div class="steps" aria-label="خطوات الدرس">
    ${Array.from({ length: n }, (_, i) => {
      const cls = i < done ? 'done' : (i === active ? 'active' : '');
      return `<span class="step ${cls}">${i < done ? '✓' : i + 1}</span><span class="line"></span>`;
    }).join('')}
    ${final ? `<span class="step flag ${done >= n ? 'done' : ''}" title="مراجعة">⚑</span>` : ''}
  </div>`;

export const bar = (pct = 0) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

/* ---------- كارت التذكرة: زوايا ناعمة + حدود ink + ظل صلب + guilloche ---------- */
export const drawTickets = () => {};

export const ticket = ({ head = 'الدرس', title = '', meta = '', code = '' }) => `
  <article class="ticket">
    <div class="inner">
      <div class="head">${head}</div>
      <div class="title">${title}</div>
      <div class="meta">${meta}</div>
      ${code ? `<div class="code">${code}</div>` : ''}
    </div>
  </article>`;

// يعزل أي مقطع لاتيني/كودي جوه نص عربي عشان اتجاهه ما يتقلبش (range(5) مش (5)range)
export function mix(s) {
  let t = String(s == null ? '' : s);
  // كلمة/دالة لاتينية: const, console.log, range(5)
  t = t.replace(/[A-Za-z][A-Za-z0-9_]*(?:[-._][A-Za-z0-9_]+)*(?:\([^)]*\))?/g, m => `<bdi dir="ltr">${m}</bdi>`);
  // سلسلة أرقام لاتينية زي "0 1 2 3 4" — من غير عزل بتتقلب في RTL
  t = t.replace(/(?<![\w\u0600-\u06FF>])(\d+(?:[ .,:\/+*()\-]\d+)+)(?![\w\u0600-\u06FF<])/g, m => `<bdi dir="ltr">${m}</bdi>`);
  return t;
}
