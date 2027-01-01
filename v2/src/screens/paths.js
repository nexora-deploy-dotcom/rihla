import { state, loadContent } from '../state.js';
import { chip, ar, lessonsLabel, mix } from '../ui/primitives.js?v=48';
// أيقونة المسار: مربع ملوّن بلون المسار + الحروف الأولى — بدل كارت نص بس
const ICON = { python: 'Py', javascript: 'JS', html: '<>', css: '#', cpp: 'C++' };
const TINT = { cpp: '180 60 120', python: '60 140 220', javascript: '200 160 40', html: '200 90 60', css: '108 60 224' };
const iconTile = (id, tint) => `<span style="width:52px;height:52px;border-radius:14px;display:grid;place-items:center;
  background:rgba(${tint || TINT[id] || '108 60 224'} / .12);color:rgb(${tint || TINT[id] || '108 60 224'});
  font-family:var(--font-mono);font-size:17px;font-weight:700;flex:0 0 auto"><bdi dir="ltr">${ICON[id] || id.slice(0, 2).toUpperCase()}</bdi></span>`;

export const render = () => `
<main class="wrap"><section class="section">
  <div class="between"><h1 class="section-type">المسارات</h1>${chip(`${ar((state.paths || []).length)} مسارات`)}</div>
  <div class="grid-paths" style="margin-top:28px;gap:16px">
    ${(state.paths || []).map(p => {
      const locked = !p.first;
      return `<a class="card" href="${locked ? '#/paths' : `#/lesson/${p.first}`}" style="display:flex;gap:16px;align-items:flex-start;${locked ? 'opacity:.65' : ''}">
        ${iconTile(p.id, p.tint)}
        <div style="flex:1;min-width:0">
          <div class="row" style="justify-content:space-between;gap:8px">
            <h3 style="font-size:21px"><bdi dir="ltr">${p.name}</bdi></h3>
            ${locked ? chip('قريبًا') : chip(lessonsLabel(p.lessons), 'lilac')}
          </div>
          <p class="sub" style="margin-top:6px">${p.subtitle || ''}</p>
          <div class="fine" style="margin-top:14px;color:var(--violet)">${locked ? 'الدروس بتتجهّز' : 'افتح المسار ←'}</div>
        </div>
      </a>`;
    }).join('')}
  </div>
</section></main>`;
// لو المحتوى مش جاهز وقت الرسم: نحمّله ونعيد رسم الشاشة نفسها
export const mount = () => {
  if ((state.paths || []).length) return;
  loadContent().then(() => {
    const app = document.getElementById('app');
    const main = app && app.querySelector('main');
    if (!main) return;
    const holder = document.createElement('div');
    holder.innerHTML = render();
    main.replaceWith(holder.querySelector('main'));
  }).catch(() => {});
};
