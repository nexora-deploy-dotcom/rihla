// Rihla API — Cloudflare Worker + Neon (HTTP driver)
const ORIGIN = 'https://nexora-deploy-dotcom.github.io';
const CORS = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'content-type,authorization',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Max-Age': '86400'
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS }
});

async function db(env, query, params = []) {
  const host = new URL(env.DATABASE_URL).host;
  const res = await fetch(`https://${host}/sql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'Neon-Connection-String': env.DATABASE_URL },
    body: JSON.stringify({ query, params })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'db_error');
  return data.rows || [];
}

const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}

async function verifyPassword(pw, stored) {
  const [scheme, iter, saltB64, hashB64] = String(stored).split('$');
  if (scheme !== 'pbkdf2') return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: unb64(saltB64), iterations: Number(iter), hash: 'SHA-256' }, key, 256);
  const a = new Uint8Array(bits), b = unb64(hashB64);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sign(payload, secret) {
  const header = b64(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = b64(enc.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`));
  return `${header}.${body}.${b64(sig)}`;
}

async function verifyToken(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('HMAC', key, unb64(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(unb64(parts[1])));
    if (p.exp && Date.now() > p.exp * 1000) return null;
    return p;
  } catch { return null; }
}

const emailOk = (e) => typeof e === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const now = () => Math.floor(Date.now() / 1000);

async function currentUser(req, env) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const claims = await verifyToken(token, env.JWT_SECRET);
  if (!claims) return null;
  const rows = await db(env, 'select id, email, name, role from users where id = $1', [claims.uid]);
  return rows[0] || null;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (path === '/' || path === '/api/health') {
        const rows = await db(env, 'select count(*)::int as paths from paths');
        return json({ ok: true, paths: rows[0]?.paths ?? 0 });
      }

      if (path === '/api/signup' && req.method === 'POST') {
        const { email, password, name } = await req.json().catch(() => ({}));
        if (!emailOk(email)) return json({ error: 'bad_email' }, 400);
        if (typeof password !== 'string' || password.length < 8) return json({ error: 'weak_password' }, 400);
        const hash = await hashPassword(password);
        try {
          const rows = await db(env,
            'insert into users (email, password_hash, name) values ($1,$2,$3) returning id, email, name, role',
            [email.toLowerCase(), hash, String(name || '').trim()]);
          const user = rows[0];
          const token = await sign({ uid: user.id, exp: now() + 60 * 60 * 24 * 30 }, env.JWT_SECRET);
          return json({ token, user }, 201);
        } catch (e) {
          if (String(e.message).includes('duplicate')) return json({ error: 'email_taken' }, 409);
          throw e;
        }
      }

      if (path === '/api/login' && req.method === 'POST') {
        const { email, password } = await req.json().catch(() => ({}));
        if (!emailOk(email) || typeof password !== 'string') return json({ error: 'bad_input' }, 400);
        const rows = await db(env, 'select id, email, name, role, password_hash from users where email = $1', [email.toLowerCase()]);
        const u = rows[0];
        if (!u || !(await verifyPassword(password, u.password_hash))) return json({ error: 'bad_credentials' }, 401);
        const token = await sign({ uid: u.id, exp: now() + 60 * 60 * 24 * 30 }, env.JWT_SECRET);
        delete u.password_hash;
        return json({ token, user: u });
      }

      if (path === '/api/me' && req.method === 'GET') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const enrollments = await db(env, 'select path_id, goal_min from enrollments where user_id = $1', [user.id]);
        const minutes = await db(env, 'select day, minutes from daily_minutes where user_id = $1 order by day desc limit 14', [user.id]);
        const progress = await db(env, 'select lesson_id, step, done, score, xp from progress where user_id = $1', [user.id]);
        return json({ user, enrollments, minutes, progress });
      }

      if (path === '/api/paths' && req.method === 'GET') {
        const paths = await db(env, 'select id, name, subtitle, tint, position from paths where published order by position');
        return json({ paths });
      }

      const m = path.match(/^\/api\/paths\/([a-z0-9+]+)\/lessons$/);
      if (m && req.method === 'GET') {
        const lessons = await db(env,
          'select id, slug, title, position, minutes, body from lessons where path_id = $1 and published order by position', [m[1]]);
        return json({ lessons });
      }

      if (path === '/api/progress' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const { lesson_id, step, done, score } = await req.json().catch(() => ({}));
        if (!lesson_id) return json({ error: 'bad_input' }, 400);
        const rows = await db(env,
          `insert into progress (user_id, lesson_id, step, done, score, xp, updated_at)
           values ($1,$2,$3,$4,$5,$6, now())
           on conflict (user_id, lesson_id) do update
             set step = greatest(progress.step, excluded.step),
                 done = progress.done or excluded.done,
                 score = greatest(progress.score, excluded.score),
                 xp = progress.xp + excluded.xp,
                 updated_at = now()
           returning step, done, score, xp`,
          [user.id, lesson_id, String(step || 1), String(!!done), String(score || 0), String(done ? 40 : 0)]);
        return json({ progress: rows[0] });
      }

      if (path === '/api/minutes' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const body = await req.json().catch(() => ({}));
        const mins = Math.max(0, Math.min(240, Number(body.minutes) || 0));
        const rows = await db(env,
          `insert into daily_minutes (user_id, day, minutes) values ($1, current_date, $2)
           on conflict (user_id, day) do update set minutes = daily_minutes.minutes + excluded.minutes
           returning day, minutes`,
          [user.id, String(mins)]);
        return json({ today: rows[0] });
      }

      return json({ error: 'not_found' }, 404);
    } catch (e) {
      return json({ error: 'server', detail: String(e.message || e).slice(0, 120) }, 500);
    }
  }
};
