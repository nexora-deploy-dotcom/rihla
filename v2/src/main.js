import { CSS, drawTickets } from './ui/primitives.js';
import { topbar, nav } from './ui/shell.js';
import * as welcome from './screens/welcome.js';
import * as auth from './screens/auth.js';
import * as onboarding from './screens/onboarding.js';
import * as dashboard from './screens/dashboard.js';
import * as paths from './screens/paths.js';
import * as lesson from './screens/lesson.js';
import * as exam from './screens/exam.js';
import { state, loadSession, loadContent } from './state.js';
import { contentApi } from './api.js';

const style = document.createElement('style');
style.textContent = CSS;
document.head.appendChild(style);

const routes = { welcome, auth, onboarding, dashboard, paths, lesson, exam };

function parse() {
  const raw = location.hash.replace(/^#\/?/, '') || 'welcome';
  const [name, ...rest] = raw.split('/');
  return { name: routes[name] ? name : 'welcome', params: rest };
}

async function render() {
  const app = document.getElementById('app');
  const { name, params } = parse();
  const mod = routes[name];
  if (mod.load) await mod.load(params);
  app.innerHTML = topbar() + mod.render(params) + nav(name);
  if (mod.mount) await mod.mount(app, params);
  drawTickets(app);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => drawTickets(app));
  window.scrollTo(0, 0);
}

async function boot() {
  try { await loadSession(); } catch {}
  try {
    await loadContent();
    await Promise.all(state.paths.map(async p => {
      try { const { lessons } = await contentApi.lessons(p.id); p.lessons = lessons.length; } catch { p.lessons = 0; }
    }));
    const firstPath = (onboarding.draft().path) || 'python';
    const { lessons } = await contentApi.lessons(firstPath);
    state.lessons = lessons;
  } catch {}
  await render();
  window.addEventListener('hashchange', render);
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => drawTickets(document), 120); });
}

boot();
