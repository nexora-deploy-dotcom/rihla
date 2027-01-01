import { state } from '../state.js';
import { chip, ar, lessonsLabel } from '../ui/primitives.js';
export const render = () => `
<main class="wrap"><section class="section">
  <div class="between"><h1 class="section-type">المسارات</h1>${chip(`${ar((state.paths || []).length)} مسارات`)}</div>
  <div class="grid-paths" style="margin-top:24px">
    ${(state.paths || []).map(p => {
      const locked = p.lessons === 0;
      return `<a class="card" href="${locked ? '#/paths' : `#/lesson?path=${p.id}`}" style="display:block;${locked ? 'opacity:.65' : ''}">
        <div class="row" style="justify-content:space-between">
          <span class="mono" style="font-size:13px;color:var(--ink-2)">${p.id.toUpperCase()}</span>
          ${locked ? chip('قريبًا') : chip(lessonsLabel(p.lessons), 'lilac')}
        </div>
        <h3 style="margin-top:14px">${p.name}</h3>
        <p class="sub">${p.subtitle || ''}</p>
        <div class="fine" style="margin-top:18px;color:var(--ink-2)">${locked ? 'الدروس بتتجهّز' : 'افتح المسار ←'}</div>
      </a>`;
    }).join('')}
  </div>
</section></main>`;
export const mount = () => {};
