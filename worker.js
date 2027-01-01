// Rihla API v2 — Cloudflare Worker + Neon (HTTP driver)
// Content CRUD (admin) · idempotent progress · AI teacher (Gemini/Groq)
const ORIGIN = 'https://nexora-deploy-dotcom.github.io';
const CORS = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'content-type,authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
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
const int = (v, lo, hi, dflt) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.max(lo, Math.min(hi, Math.trunc(n)));
};
const str = (v, max = 400) => String(v == null ? '' : v).trim().slice(0, max);

async function currentUser(req, env) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const claims = await verifyToken(token, env.JWT_SECRET);
  if (!claims) return null;
  const rows = await db(env, 'select id, email, name, role from users where id = $1', [claims.uid]);
  return rows[0] || null;
}

const isAdmin = (u) => !!u && (u.role === 'admin' || u.role === 'teacher');

// --- AI teacher ---------------------------------------------------------
async function askGemini(env, messages) {
  const model = env.GEMINI_MODEL || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { temperature: 0.4, maxOutputTokens: 700 }
      })
    });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || 'gemini_error');
  const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text).join('').trim();
  if (!text) throw new Error('gemini_empty');
  return text;
}

async function askWorkersAI(env, messages) {
  const models = env.AI_MODEL ? [env.AI_MODEL] : [
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    '@cf/qwen/qwen2.5-coder-32b-instruct',
    '@cf/meta/llama-4-scout-17b-16e-instruct',
    '@cf/google/gemma-3-12b-it'
  ];
  let lastErr = 'workers_ai_unavailable';
  for (const model of models) {
    try {
      const res = await env.AI.run(model, {
        messages: messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'system' : 'user'), content: m.content })),
        max_tokens: 700,
        temperature: 0.4
      });
      const text = String(res?.response || '').trim();
      if (text) return { text, model };
      lastErr = 'workers_ai_empty:' + model;
    } catch (e) {
      lastErr = String(e.message || e).slice(0, 120) + ':' + model;
    }
  }
  throw new Error(lastErr);
}

async function askGroq(env, messages) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.GROQ_API_KEY}` },
    body: JSON.stringify({ model: env.GROQ_MODEL || 'llama-3.3-70b-versatile', temperature: 0.4, messages })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || 'groq_error');
  const text = (data.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error('groq_empty');
  return text;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (path === '/' || path === '/api/health') {
        const rows = await db(env, `select
            (select count(*)::int from paths) as paths,
            (select count(*)::int from lessons) as lessons,
            (select count(*)::int from users) as users`);
        return json({ ok: true, ...rows[0], ai: !!(env.AI || env.GEMINI_API_KEY || env.GROQ_API_KEY) });
      }

      // ---------------- auth ----------------
      if (path === '/api/signup' && req.method === 'POST') {
        const { email, password, name } = await req.json().catch(() => ({}));
        if (!emailOk(email)) return json({ error: 'bad_email' }, 400);
        if (typeof password !== 'string' || password.length < 8) return json({ error: 'weak_password' }, 400);
        const hash = await hashPassword(password);
        try {
          const rows = await db(env,
            'insert into users (email, password_hash, name) values ($1,$2,$3) returning id, email, name, role',
            [email.toLowerCase(), hash, str(name, 80)]);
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
        const progress = await db(env,
          'select lesson_id, step, done, score, xp, updated_at from progress where user_id = $1 order by updated_at desc', [user.id]);
        const totals = await db(env,
          `select coalesce(sum(xp),0)::int as xp, count(*) filter (where done)::int as lessons_done
             from progress where user_id = $1`, [user.id]);
        return json({ user, enrollments, minutes, progress, totals: totals[0] });
      }

      // ---------------- content: read ----------------
      if (path === '/api/paths' && req.method === 'GET') {
        const all = url.searchParams.get('all') === '1';
        const admin = all ? await currentUser(req, env) : null;
        const rows = await db(env, all && isAdmin(admin)
          ? 'select id, name, subtitle, tint, position, published from paths order by position'
          : 'select id, name, subtitle, tint, position from paths where published order by position');
        return json({ paths: rows });
      }

      let m = path.match(/^\/api\/paths\/([a-z0-9+_-]+)\/lessons$/);
      if (m && req.method === 'GET') {
        const all = url.searchParams.get('all') === '1';
        const admin = all ? await currentUser(req, env) : null;
        const rows = await db(env, all && isAdmin(admin)
          ? 'select id, path_id, slug, title, position, minutes, body, published from lessons where path_id = $1 order by position'
          : 'select id, path_id, slug, title, position, minutes, body from lessons where path_id = $1 and published order by position', [m[1]]);
        return json({ lessons: rows });
      }

      m = path.match(/^\/api\/lessons\/([0-9a-f-]{36})$/);
      if (m && req.method === 'GET') {
        const rows = await db(env, 'select id, path_id, slug, title, position, minutes, body, published from lessons where id = $1', [m[1]]);
        if (!rows[0]) return json({ error: 'not_found' }, 404);
        return json({ lesson: rows[0] });
      }

      // ---------------- content: write (admin) ----------------
      if (path === '/api/admin/claim' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const { key } = await req.json().catch(() => ({}));
        if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ error: 'forbidden' }, 403);
        const rows = await db(env, "update users set role = 'admin' where id = $1 returning id, email, name, role", [user.id]);
        const token = await sign({ uid: user.id, exp: now() + 60 * 60 * 24 * 30 }, env.JWT_SECRET);
        return json({ user: rows[0], token });
      }

      if (path === '/api/admin/migrate' && req.method === 'POST') {
        const { key } = await req.json().catch(() => ({}));
        if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ error: 'forbidden' }, 403);
        await db(env, `create table if not exists ai_messages (
            id uuid primary key default gen_random_uuid(),
            user_id uuid not null references users(id) on delete cascade,
            lesson_id uuid references lessons(id) on delete cascade,
            role text not null check (role in ('user','assistant')),
            content text not null,
            created_at timestamptz not null default now())`);
        await db(env, 'create index if not exists ai_messages_thread_idx on ai_messages (user_id, lesson_id, created_at)');
        await db(env, `create table if not exists audit_log (
            id bigserial primary key,
            user_id uuid references users(id) on delete set null,
            action text not null,
            target text,
            at timestamptz not null default now())`);
        await db(env, `create table if not exists chapter_records (
            user_id uuid not null references users(id) on delete cascade,
            lesson_id text not null,
            best_score int not null default 0,
            total int not null default 8,
            diamonds int not null default 0,
            attempts int not null default 0,
            updated_at timestamptz not null default now(),
            primary key (user_id, lesson_id))`);
        await db(env, 'create index if not exists chapter_records_user_idx on chapter_records (user_id, updated_at desc)');
        return json({ ok: true, migrated: ['ai_messages', 'audit_log', 'chapter_records'] });
      }

      if (path === '/api/paths' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
        const b = await req.json().catch(() => ({}));
        const id = str(b.id, 32).toLowerCase().replace(/[^a-z0-9+_-]/g, '');
        if (!id || !str(b.name, 80)) return json({ error: 'bad_input' }, 400);
        const rows = await db(env,
          `insert into paths (id, name, subtitle, tint, position, published)
           values ($1,$2,$3,$4,$5,$6)
           on conflict (id) do update set name = excluded.name, subtitle = excluded.subtitle,
             tint = excluded.tint, position = excluded.position, published = excluded.published
           returning id, name, subtitle, tint, position, published`,
          [id, str(b.name, 80), str(b.subtitle, 160), str(b.tint, 40) || '34 211 238', int(b.position, 0, 999, 99), b.published !== false]);
        await db(env, 'insert into audit_log (user_id, action, target) values ($1,$2,$3)', [user.id, 'path.upsert', id]);
        return json({ path: rows[0] });
      }

      m = path.match(/^\/api\/paths\/([a-z0-9+_-]+)$/);
      if (m && req.method === 'PATCH') {
        const user = await currentUser(req, env);
        if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
        const b = await req.json().catch(() => ({}));
        const rows = await db(env,
          `update paths set
             name = coalesce($2, name), subtitle = coalesce($3, subtitle),
             tint = coalesce($4, tint), position = coalesce($5, position), published = coalesce($6, published)
           where id = $1
           returning id, name, subtitle, tint, position, published`,
          [m[1], b.name ? str(b.name, 80) : null, b.subtitle != null ? str(b.subtitle, 160) : null,
           b.tint ? str(b.tint, 40) : null, b.position != null ? int(b.position, 0, 999, 0) : null,
           typeof b.published === 'boolean' ? b.published : null]);
        if (!rows[0]) return json({ error: 'not_found' }, 404);
        await db(env, 'insert into audit_log (user_id, action, target) values ($1,$2,$3)', [user.id, 'path.update', m[1]]);
        return json({ path: rows[0] });
      }
      if (m && req.method === 'DELETE') {
        const user = await currentUser(req, env);
        if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
        const rows = await db(env, 'delete from paths where id = $1 returning id', [m[1]]);
        if (!rows[0]) return json({ error: 'not_found' }, 404);
        await db(env, 'insert into audit_log (user_id, action, target) values ($1,$2,$3)', [user.id, 'path.delete', m[1]]);
        return json({ deleted: rows[0].id });
      }

      m = path.match(/^\/api\/paths\/([a-z0-9+_-]+)\/lessons$/);
      if (m && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
        const b = await req.json().catch(() => ({}));
        const slug = str(b.slug, 60).toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!slug || !str(b.title, 160)) return json({ error: 'bad_input' }, 400);
        const rows = await db(env,
          `insert into lessons (path_id, slug, title, position, minutes, body, published)
           values ($1,$2,$3,$4,$5,$6,$7)
           on conflict (path_id, slug) do update set title = excluded.title, position = excluded.position,
             minutes = excluded.minutes, body = excluded.body, published = excluded.published
           returning id, path_id, slug, title, position, minutes, body, published`,
          [m[1], slug, str(b.title, 160), int(b.position, 0, 999, 99), int(b.minutes, 1, 240, 8),
           JSON.stringify(b.body || {}), b.published !== false]);
        await db(env, 'insert into audit_log (user_id, action, target) values ($1,$2,$3)', [user.id, 'lesson.upsert', rows[0].id]);
        return json({ lesson: rows[0] });
      }

      m = path.match(/^\/api\/lessons\/([0-9a-f-]{36})$/);
      if (m && req.method === 'PATCH') {
        const user = await currentUser(req, env);
        if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
        const b = await req.json().catch(() => ({}));
        const rows = await db(env,
          `update lessons set
             title = coalesce($2, title), position = coalesce($3, position),
             minutes = coalesce($4, minutes), body = coalesce($5, body), published = coalesce($6, published)
           where id = $1
           returning id, path_id, slug, title, position, minutes, body, published`,
          [m[1], b.title ? str(b.title, 160) : null, b.position != null ? int(b.position, 0, 999, 0) : null,
           b.minutes != null ? int(b.minutes, 1, 240, 8) : null,
           b.body != null ? JSON.stringify(b.body) : null,
           typeof b.published === 'boolean' ? b.published : null]);
        if (!rows[0]) return json({ error: 'not_found' }, 404);
        await db(env, 'insert into audit_log (user_id, action, target) values ($1,$2,$3)', [user.id, 'lesson.update', m[1]]);
        return json({ lesson: rows[0] });
      }
      if (m && req.method === 'DELETE') {
        const user = await currentUser(req, env);
        if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
        const rows = await db(env, 'delete from lessons where id = $1 returning id', [m[1]]);
        if (!rows[0]) return json({ error: 'not_found' }, 404);
        await db(env, 'insert into audit_log (user_id, action, target) values ($1,$2,$3)', [user.id, 'lesson.delete', m[1]]);
        return json({ deleted: rows[0].id });
      }

      // ---------------- progress + minutes (idempotent) ----------------
      if (path === '/api/progress' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const { lesson_id, step, done, score } = await req.json().catch(() => ({}));
        if (!lesson_id) return json({ error: 'bad_input' }, 400);
        const lesson = await db(env, 'select id from lessons where id = $1', [lesson_id]);
        if (!lesson[0]) return json({ error: 'unknown_lesson' }, 400);
        const st = int(step, 0, 99, 1), sc = int(score, 0, 100, 0), isDone = !!done;
        const rows = await db(env,
          `insert into progress (user_id, lesson_id, step, done, score, xp, updated_at)
           values ($1,$2,$3,$4,$5,$6, now())
           on conflict (user_id, lesson_id) do update
             set step = greatest(progress.step, excluded.step),
                 done = progress.done or excluded.done,
                 score = greatest(progress.score, excluded.score),
                 xp = case when progress.done then progress.xp
                           else greatest(progress.xp, excluded.xp) end,
                 updated_at = now()
           returning lesson_id, step, done, score, xp`,
          [user.id, lesson_id, String(st), String(isDone), String(sc), String(isDone ? 40 : 0)]);
        return json({ progress: rows[0] });
      }

      if (path === '/api/minutes' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const b = await req.json().catch(() => ({}));
        const mins = int(b.minutes, 0, 240, 0);
        const mode = b.mode === 'set' ? 'set' : 'add';
        const rows = await db(env,
          `insert into daily_minutes (user_id, day, minutes) values ($1, current_date, $2)
           on conflict (user_id, day) do update set minutes =
             case when $3 = 'set' then excluded.minutes else daily_minutes.minutes + excluded.minutes end
           returning day, minutes`,
          [user.id, String(mins), mode]);
        return json({ today: rows[0], mode });
      }

      // ---------------- chapter records: نتيجة اختبار الفصل + الماسات ----------------
      if (path === '/api/chapters' && req.method === 'GET') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const rows = await db(env, `select lesson_id, best_score, total, diamonds, attempts, updated_at
            from chapter_records where user_id = $1 order by updated_at desc`, [user.id]);
        return json({ chapters: rows });
      }

      const cm = path.match(/^\/api\/chapters\/([\w-]{1,64})\/result$/);
      if (cm && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const b = await req.json().catch(() => ({}));
        const score = int(b.score, 0, 99, 0);
        const total = int(b.total, 1, 99, 8);
        const diamonds = int(b.diamonds, 0, 5, 0);
        const rows = await db(env,
          `insert into chapter_records (user_id, lesson_id, best_score, total, diamonds, attempts, updated_at)
           values ($1,$2,$3,$4,$5,1, now())
           on conflict (user_id, lesson_id) do update set
             diamonds = case when excluded.best_score > chapter_records.best_score
                             then excluded.diamonds else chapter_records.diamonds end,
             best_score = greatest(chapter_records.best_score, excluded.best_score),
             total = excluded.total,
             attempts = chapter_records.attempts + 1,
             updated_at = now()
           returning lesson_id, best_score, total, diamonds, attempts`,
          [user.id, cm[1], String(score), String(total), String(diamonds)]);
        return json({ chapter: rows[0] });
      }

      // ---------------- AI teacher ----------------
      if (path === '/api/ai/ask' && req.method === 'POST') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        if (!env.AI && !env.GEMINI_API_KEY && !env.GROQ_API_KEY) return json({ error: 'ai_not_configured' }, 503);
        const b = await req.json().catch(() => ({}));
        const question = str(b.question, 1200);
        if (question.length < 2) return json({ error: 'bad_input' }, 400);
        let lesson = null;
        if (b.lesson_id) {
          const rows = await db(env, 'select id, title, minutes, body from lessons where id = $1', [b.lesson_id]);
          lesson = rows[0] || null;
        }
        const history = await db(env,
          `select role, content from ai_messages
            where user_id = $1 and lesson_id is not distinct from $2
            order by created_at desc limit 6`, [user.id, lesson ? lesson.id : null]);
        const system = [
          'أنت مدرّس برمجة مصري بسيط وودود في منصة «رحلة».',
          'ردّك بالعربي الفصيح المبسط مع المصطلحات التقنية بالإنجليزي كما هي.',
          'خليك قصير: ٣ إلى ٦ أسطر، وخطوة عملية واحدة الطالب ينفذها.',
          'أي كود تحطه في بلوك منفصل بين ثلاث علامات ``` مع اسم اللغة على السطر الأول، مثال: ```js.',
          'جوه بلوك الكود: أسماء المتغيرات والدوال بالإنجليزي بس (myName, age, console.log) — ممنوع أي حرف عربي أو تعليق عربي جوه الكود.',
          'الشرح كله بالعربي بره بلوك الكود. لو جبت اسم دالة أو كلمة كود جوه الشرح حطها بين علامتي ` باكتيك.',
          'متكتبش كود كامل جاهز للنسخ لو السؤال تدريب — وجّهه بدل ما تحلّله.',
          lesson ? `الدرس الحالي: «${lesson.title}» (${lesson.minutes} دقايق). محتواه: ${JSON.stringify(lesson.body).slice(0, 1200)}` : ''
        ].filter(Boolean).join('\n');
        const messages = [
          { role: 'system', content: system },
          ...history.slice().reverse().map(r => ({ role: r.role, content: r.content })),
          { role: 'user', content: question }
        ];
        let answer, model = 'workers-ai';
        try {
          model = 'workers-ai';
          if (env.AI) { const r = await askWorkersAI(env, messages); answer = r.text; model = r.model; }
          else if (env.GEMINI_API_KEY) answer = await askGemini(env, messages);
          else { answer = await askGroq(env, messages); model = 'groq'; }
        } catch (e) {
          return json({ error: 'ai_failed', detail: String(e.message || e).slice(0, 120) }, 502);
        }
        await db(env, 'insert into ai_messages (user_id, lesson_id, role, content) values ($1,$2,$3,$4)',
          [user.id, lesson ? lesson.id : null, 'user', question]);
        const saved = await db(env,
          'insert into ai_messages (user_id, lesson_id, role, content) values ($1,$2,$3,$4) returning id, created_at',
          [user.id, lesson ? lesson.id : null, 'assistant', answer]);
        return json({ answer, model, message_id: saved[0].id, at: saved[0].created_at });
      }

      if (path === '/api/ai/history' && req.method === 'GET') {
        const user = await currentUser(req, env);
        if (!user) return json({ error: 'unauth' }, 401);
        const lessonId = url.searchParams.get('lesson_id');
        const rows = await db(env,
          `select id, role, content, created_at from ai_messages
            where user_id = $1 and lesson_id is not distinct from $2
            order by created_at limit 50`, [user.id, lessonId || null]);
        return json({ messages: rows });
      }

      return json({ error: 'not_found' }, 404);
    } catch (e) {
      return json({ error: 'server', detail: String(e.message || e).slice(0, 160) }, 500);
    }
  }
};
