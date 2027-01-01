// Rihla — طبقة الاتصال بالـAPI. مفيش أي حاجة بصرية هنا.
// الـWorker: Cloudflare + Neon. كل الشاشات بتكلّم الدوال دي بس.
export const API = 'https://rihla-api.medosscf.workers.dev';

const TOKEN_KEY = 'rihla:token';
const USER_KEY = 'rihla:user';

export const session = {
  get token() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set token(v) { try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch {} },
  get user() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } },
  set user(u) { try { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); } catch {} },
  clear() { this.token = null; this.user = null; }
};

export const ERR = {
  bad_email: 'اكتب إيميل صحيح.',
  weak_password: 'الباسورد لازم ٨ حروف على الأقل.',
  email_taken: 'الإيميل ده متسجل قبل كده — جرّب تدخل بيه.',
  bad_credentials: 'الإيميل أو الباسورد غلط.',
  unauth: 'الجلسة انتهت — سجّل دخول تاني.',
  forbidden: 'مالكش صلاحية على الحاجة دي.',
  unknown_lesson: 'الدرس ده مش موجود في قاعدة البيانات.',
  ai_not_configured: 'المدرّس الذكي لسه مش متفعّل — محتاج مفتاح.',
  ai_failed: 'المدرّس مش قادر يرد دلوقتي — جرّب تاني.',
  server: 'السيرفر وقع في حاجة — جرّب تاني بعد شوية.',
  offline: 'مش قادر أوصل للسيرفر. اتأكد من النت وجرّب تاني.'
};

export async function api(path, { method = 'GET', body, keepSession = false } = {}) {
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: { 'content-type': 'application/json', ...(session.token ? { authorization: 'Bearer ' + session.token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error(ERR.offline);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && session.token && !keepSession) session.clear();
    throw new Error(ERR[data.error] || ERR.server);
  }
  return data;
}

export const authApi = {
  signup: (email, password, name) => api('/api/signup', { method: 'POST', body: { email, password, name } }),
  login: (email, password) => api('/api/login', { method: 'POST', body: { email, password } }),
  me: () => api('/api/me'),
  claimAdmin: (key) => api('/api/admin/claim', { method: 'POST', body: { key } })
};

export const contentApi = {
  paths: ({ all = false } = {}) => api('/api/paths' + (all ? '?all=1' : '')),
  lessons: (pathId, { all = false } = {}) => api(`/api/paths/${pathId}/lessons` + (all ? '?all=1' : '')),
  lesson: (id) => api(`/api/lessons/${id}`),
  createPath: (p) => api('/api/paths', { method: 'POST', body: p }),
  updatePath: (id, patch) => api(`/api/paths/${id}`, { method: 'PATCH', body: patch }),
  deletePath: (id) => api(`/api/paths/${id}`, { method: 'DELETE' }),
  createLesson: (pathId, lesson) => api(`/api/paths/${pathId}/lessons`, { method: 'POST', body: lesson }),
  updateLesson: (id, patch) => api(`/api/lessons/${id}`, { method: 'PATCH', body: patch }),
  deleteLesson: (id) => api(`/api/lessons/${id}`, { method: 'DELETE' })
};

export const progressApi = {
  save: (lessonId, { step = 1, done = false, score = 0 } = {}) =>
    api('/api/progress', { method: 'POST', body: { lesson_id: lessonId, step, done, score } }),
  minutes: (minutes, mode = 'add') => api('/api/minutes', { method: 'POST', body: { minutes, mode } })
};

export const chapterApi = {
  list: () => api('/api/chapters'),
  save: (lessonId, { score, total, diamonds }) =>
    api(`/api/chapters/${lessonId}/result`, { method: 'POST', body: { score, total, diamonds } })
};

export const aiApi = {
  ask: (question, lessonId) => api('/api/ai/ask', { method: 'POST', body: { question, lesson_id: lessonId } }),
  history: (lessonId) => api('/api/ai/history' + (lessonId ? `?lesson_id=${lessonId}` : ''))
};
