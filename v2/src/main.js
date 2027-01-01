import { CSS, drawTickets } from './ui/primitives.js?v=20';
import { topbar, nav } from './ui/shell.js?v=20';
import { state, loadSession, loadContent } from './state.js?v=20';
import { contentApi } from './api.js?v=20';

const BUILD = '20'; // يترفع مع كل نشر عشان كاش الموديولات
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
  const raw = location.hash.replace(/^#\/?/, '') || 'welcome';
  const [name, ...rest] = raw.split('/');
  return { name: SCREENS.includes(name) ? name : 'welcome', params: rest };
}

async function render() {
  const app = document.getElementById('app');
  const { name, params } = parse();
  const m = await mod(name);
  if (m.load) await m.load(params);
  app.innerHTML = topbar() + m.render(params) + nav(name);
  if (m.mount) await m.mount(app, params);
  drawTickets(app);
  window.scrollTo(0, 0);
}

async function boot() {
  try { await loadSession(); } catch {}
  try {
    await loadContent();
    await Promise.all(state.paths.map(async p => {
      try { const { lessons } = await contentApi.lessons(p.id); p.lessons = lessons.length; } catch { p.lessons = 0; }
    }));
    const firstPath = 'javascript';
    const { lessons } = await contentApi.lessons(firstPath);
    state.lessons = lessons;
  } catch {}
  await render();
  window.addEventListener('hashchange', render);
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => drawTickets(document), 120); });
}

boot();
