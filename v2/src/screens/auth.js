import { field, btn } from '../ui/primitives.js?v=40';
import { authApi, session } from '../api.js?v=40';
let mode = 'login', busy = false;
export const render = () => `<main class="wrap"><section class="section">
  <div style="max-width:460px;margin-inline:auto">
    <div class="fine">حسابك في رحلة</div>
    <h1 class="section-type" style="margin-top:10px">${mode === 'login' ? 'ادخل تكمّل' : 'اعمل حساب'}</h1>
    <div class="card" style="margin-top:22px">
      <div class="row" style="gap:8px;margin-bottom:18px">
        <button class="chip ${mode === 'login' ? 'yolk' : ''}" data-mode="login">دخول</button>
        <button class="chip ${mode === 'signup' ? 'yolk' : ''}" data-mode="signup">حساب جديد</button>
      </div>
      <form id="af" class="stack" style="gap:16px">
        ${mode === 'signup' ? field('الاسم', { name: 'name', placeholder: 'اسمك' }) : ''}
        ${field('الإيميل', { type: 'email', name: 'email', placeholder: 'you@example.com' })}
        ${field('الباسورد', { type: 'password', name: 'password', placeholder: '٨ حروف على الأقل' })}
        <p class="fine" id="msg" style="color:var(--bad);min-height:18px"></p>
        <button class="btn btn-primary" type="submit" style="width:100%">${mode === 'login' ? 'دخول' : 'اعمل الحساب'}</button>
      </form>
    </div>
  </div>
</section></main>`;
export const mount = (root) => {
  root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; root.innerHTML = render(); mount(root); });
  const f = root.querySelector('#af');
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const msg = root.querySelector('#msg');
    const email = f.elements.namedItem('email').value.trim();
    const password = f.elements.namedItem('password').value;
    const nameEl = f.elements.namedItem('name');
    msg.textContent = '';
    busy = true;
    try {
      const data = mode === 'login' ? await authApi.login(email, password) : await authApi.signup(email, password, nameEl ? nameEl.value : '');
      session.token = data.token; session.user = data.user;
      // حساب جديد ← onboarding الأول، دخول ← الداشبورد
      location.hash = mode === 'signup' ? '#/onboarding' : '#/dashboard';
      location.reload();
    } catch (err) { msg.textContent = err.message; }
    finally { busy = false; }
  };
};
