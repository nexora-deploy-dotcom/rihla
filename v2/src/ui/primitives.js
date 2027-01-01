// مكوّنات رحلة الأساسية — كل واحدة بترجّع HTML، ومفيش لون مكتوب بالإيد.
export const CSS = `
.card{
  background:var(--paper);color:var(--ink);
  border:var(--line);border-radius:var(--r-card);
  box-shadow:var(--shadow-ink);padding:28px;
}
.card h3{font-size:var(--t-h);line-height:var(--lh-h);font-weight:var(--w-h);letter-spacing:var(--ls-h)}
.card .sub{color:var(--ink-2);font-size:var(--t-body);line-height:var(--lh-body);margin-top:10px}

.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:10px;
  height:var(--h-btn);padding:0 30px;border-radius:var(--r-field);
  border:var(--line);font-size:var(--t-btn);font-weight:var(--w-btn);
  font-family:var(--font-ar);letter-spacing:0;cursor:pointer;
  transition:transform var(--dur-btn) var(--ease-pane),box-shadow var(--dur-btn) var(--ease-pane);
  text-align:center;text-decoration:none;
}
.btn-primary{background:var(--ink);color:var(--paper);box-shadow:var(--shadow-ink)}
.btn-yolk{background:var(--yolk);color:var(--ink);box-shadow:var(--shadow-yolk)}
.btn-ghost{
  background:var(--lilac);color:var(--ink);border-radius:var(--r-ghost);
  height:auto;padding:12px 20px;font-size:var(--t-body);font-weight:var(--w-btn);
  box-shadow:0 3px 0 var(--ink);
}
.btn:hover{transform:translateY(-1px)}
.btn:active{transform:translateY(4px);box-shadow:0 1px 0 var(--ink)}
.btn:focus-visible{outline:4px solid var(--yolk);outline-offset:3px}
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
.field input:focus{box-shadow:0 0 0 4px var(--yolk)}

.chip{
  display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;
  border:var(--line);background:var(--paper);color:var(--ink);
  font-size:var(--t-label);font-weight:var(--w-label);
}
.chip.yolk{background:var(--yolk)}
.chip.lilac{background:var(--lilac)}

.steps{display:flex;align-items:center;gap:14px}
.step{
  width:44px;height:44px;border-radius:999px;border:var(--line);
  display:grid;place-items:center;background:var(--paper);color:var(--ink);
  font-weight:800;font-size:16px;
  transition:transform var(--dur-step) var(--ease-spring),background var(--dur-btn) linear;
}
.step.active{background:var(--yolk);transform:scale(1.12)}
.step.done{background:var(--ink);color:var(--paper);box-shadow:0 3px 0 var(--violet-lo)}
.steps .line{flex:1;height:3px;background:var(--ink);opacity:.25}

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

export const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;

export const steps = (n, active = 0, done = 0) => `
  <div class="steps">
    ${Array.from({ length: n }, (_, i) => {
      const cls = i < done ? 'done' : (i === active ? 'active' : '');
      return `<span class="step ${cls}">${i < done ? '✓' : i + 1}</span>${i < n - 1 ? '<span class="line"></span>' : ''}`;
    }).join('')}
  </div>`;

export const bar = (pct = 0) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

/* ---------- signature: تذكرة بحواف مشرشرة، مرسومة SVG بالبكسل ---------- */
export const TICKET = { pitch: 23.4, arc: 9, radius: 20, stroke: 3 };

function topEdge(x0, x1, y, pitch, arc) {
  const n = Math.max(2, Math.round((x1 - x0) / pitch));
  const p = (x1 - x0) / n;
  let d = '';
  for (let i = 0; i < n; i++) {
    const c = x0 + p * (i + 0.5);
    d += ` L${(c - arc).toFixed(2)} ${y}`;
    d += ` A${arc} ${arc} 0 0 0 ${(c + arc).toFixed(2)} ${y}`;
  }
  return d + ` L${x1} ${y}`;
}

function bottomEdge(x0, x1, y, pitch, arc) {
  const n = Math.max(2, Math.round((x1 - x0) / pitch));
  const p = (x1 - x0) / n;
  let d = '';
  for (let i = n - 1; i >= 0; i--) {
    const c = x0 + p * (i + 0.5);
    d += ` L${(c + arc).toFixed(2)} ${y}`;
    d += ` A${arc} ${arc} 0 0 0 ${(c - arc).toFixed(2)} ${y}`;
  }
  return d + ` L${x0} ${y}`;
}

function ticketPath(w, h, pitch, arc, R) {
  const s = TICKET.stroke / 2;
  const L = s, Rt = w - s, T = s, B = h - s;
  const x0 = L + R, x1 = Rt - R;
  return [
    `M${x0.toFixed(2)} ${T}`,
    topEdge(x0, x1, T, pitch, arc),
    `A${R} ${R} 0 0 1 ${Rt} ${(T + R).toFixed(2)}`,
    `L${Rt} ${(B - R).toFixed(2)}`,
    `A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${B}`,
    bottomEdge(x0, x1, B, pitch, arc),
    `A${R} ${R} 0 0 1 ${L} ${(B - R).toFixed(2)}`,
    `L${L} ${(T + R).toFixed(2)}`,
    `A${R} ${R} 0 0 1 ${x0.toFixed(2)} ${T}`,
    'Z'
  ].join(' ');
}

export function drawTickets(root = document) {
  root.querySelectorAll('[data-ticket]').forEach(el => {
    const box = el.getBoundingClientRect();
    const w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    const { pitch, arc, radius } = TICKET;
    const usable = w - radius * 2;
    const n = Math.max(3, Math.round(usable / pitch));
    const p = usable / n;
    const d = ticketPath(w, h, p, arc, radius);
    const old = el.querySelector('svg.tk');
    if (old) old.remove();
    el.insertAdjacentHTML('afterbegin',
      `<svg class="tk" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
         <path d="${d}" fill="var(--paper)" stroke="var(--ink)" stroke-width="${TICKET.stroke}" stroke-linejoin="round"/>
       </svg>`);
  });
}

const bars = [2, 4, 2, 6, 2, 8, 3, 2, 5, 2, 7, 2, 3, 6, 2, 4, 8, 2, 3, 5, 2, 7, 4, 2];
export const ticket = ({ head = 'الدرس', title = '', meta = '', code = '' }) => `
  <article class="ticket" data-ticket>
    <div class="inner">
      <div class="head">${head}</div>
      <div class="title">${title}</div>
      <div class="meta">${meta}</div>
      <div class="barcode">${bars.map(h => `<i style="width:${h}px"></i>`).join('')}</div>
      <div class="code">${code}</div>
    </div>
  </article>`;
