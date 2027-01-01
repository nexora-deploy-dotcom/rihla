import { CSS, drawTickets } from './ui/primitives.js?v=40';
import { topbar, nav } from './ui/shell.js?v=40';
import { state, loadSession, loadContent } from './state.js?v=40';
import { contentApi } from './api.js?v=40';

const BUILD = '40'; // يترفع مع كل نشر عشان كاش الموديولات
const style = document.createElement('style');
style.textContent = CSS;
document.head.appendChild(style);

const SCREENS = ['welcome', 'auth', 'onboarding', 'dashboard', 'paths', 'lesson', 'exam', 'editor'];
const mods = {};
// تحميل الشاشة عند الحاجة بس — بدل تحميل ٨ شاشات قبل أول رسم
async function mod(name) {
  if (!mods[name]) mods[name] = await import(`./screens/${name}.js?v=${BUILD}`);
  return mods[name];
}

function parse() {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0] || 'welcome';
  const [name, ...rest] = raw.split('/');
  return { name: SCREENS.includes(name) ? name : 'welcome', params: rest };
}

async function render() {
  const app = document.getElementById('app');
  const { name, params } = parse();
  if (!state.paths.length) { try { await loadContentMeta(); } catch {} }
  const m = await mod(name);
  if (m.load) await m.load(params);
  app.innerHTML = topbar() + m.render(params) + nav(name);
  if (m.mount) await m.mount(app, params);
  drawTickets(app);
  window.scrollTo(0, 0);
}

// محتوى المسارات + عدد الدروس + أول درس في كل مسار (مصدر واحد للروابط)
async function loadContentMeta() {
  await loadContent();
  await Promise.all(state.paths.map(async p => {
    try {
      const { lessons } = await contentApi.lessons(p.id);
      p.lessons = lessons.length;
      p.first = (lessons[0] && lessons[0].id) || null;
    } catch { p.lessons = 0; p.first = null; }
  }));
  const { lessons } = await contentApi.lessons('javascript');
  state.lessons = lessons;
}

async function boot() {
  try { await loadSession(); } catch {}
  try { await loadContentMeta(); } catch {}
  await render();
  window.addEventListener('hashchange', render);
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => drawTickets(document), 120); });
}

boot();
