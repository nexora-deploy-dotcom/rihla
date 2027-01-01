import { CSS, drawTickets } from './ui/primitives.js?v=16';
import { topbar, nav } from './ui/shell.js?v=16';
import { state, loadSession, loadContent } from './state.js?v=16';
import { contentApi } from './api.js?v=16';

const BUILD = '16'; // يترفع مع كل نشر عشان كاش الموديولات
const style = document.createElement('style');
style.textContent = CSS;
document.head.appendChild(style);

const SCREENS = ['welcome', 'auth', 'onboarding', 'dashboard', 'paths', 'lesson', 'exam', 'editor'];
const mods = {};

async function loadMods() {
  await Promise.all(SCREENS.map(async (name) => {
    mods[name] = await import(`./screens/${name}.js?v=${BUILD}`);
  }));
}

function parse() {
  const raw = location.hash.replace(/^#\/?/, '') || 'welcome';
  const [name, ...rest] = raw.split('/');
  return { name: mods[name] ? name : 'welcome', params: rest };
}

async function render() {
  const app = document.getElementById('app');
  const { name, params } = parse();
  const mod = mods[name];
  if (mod.load) await mod.load(params);
  app.innerHTML = topbar() + mod.render(params) + nav(name);
  if (mod.mount) await mod.mount(app, params);
  drawTickets(app);
  window.scrollTo(0, 0);
}

async function boot() {
  await loadMods();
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
