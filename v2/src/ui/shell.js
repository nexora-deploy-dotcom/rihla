import { session } from '../api.js?v=69';
const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/></svg>',
  paths: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
  lesson: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7.5h8M8 11h5"/></svg>',
  exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  editor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m8 8-4 4 4 4M16 8l4 4-4 4"/></svg>'
};
const initials = (name) => (name || '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('') || '؟';
export const topbar = () => {
  const u = session.user;
  return `<header class="topbar"><div class="wrap in">
    <a class="brand" href="#/welcome"><span class="mark">ر</span>رحلة</a>
    <div class="row" style="gap:10px">
      <a href="#/paths" class="btn btn-ghost" style="padding:10px 16px">المسارات</a>
      <span class="avatar-slot" title="${u ? u.name || u.email : 'زائر'}">${u ? initials(u.name) : 'زائر'}</span>
    </div>
  </div></header>`;
};
export const nav = (active = '') => {
  const role = (session.user && session.user.role) || '';
  const items = [['dashboard', 'الرئيسية'], ['paths', 'المسارات'], ['lesson', 'الدرس'], ['exam', 'الاختبار']];
  if (role === 'admin' || role === 'teacher') items.push(['editor', 'المحرر']);
  return `<nav class="nav" aria-label="التنقل">
  ${items.map(([r, label]) => `<a href="#/${r}" ${active === r ? 'aria-current="page"' : ''}>${ICONS[r] || ""}${label}</a>`).join('')}
</nav>`;
};
