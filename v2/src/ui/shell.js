import { session } from '../api.js?v=38';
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
  ${items.map(([r, label]) => `<a href="#/${r}" ${active === r ? 'aria-current="page"' : ''}><span class="dot"></span>${label}</a>`).join('')}
</nav>`;
};
