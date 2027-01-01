// حالة الجلسة والتقدّم — كل الأرقام محسوبة من السيرفر، مفيش أرقام مزروعة.
import { session, authApi, progressApi, contentApi } from './api.js?v=38';

export const state = {
  user: session.user,
  paths: [],
  lessons: [],
  progress: [],      // [{lesson_id, step, done, score, xp}]
  minutes: [],       // [{day, minutes}]
  totals: { xp: 0, lessons_done: 0 },
  ai: [],            // محادثة الدرس الحالي
  ready: false
};

export const isAdmin = () => !!state.user && (state.user.role === 'admin' || state.user.role === 'teacher');
export const signedIn = () => !!session.token;

export async function loadSession() {
  if (!session.token) { state.ready = true; return false; }
  const me = await authApi.me();
  state.user = me.user;
  session.user = me.user;
  state.progress = me.progress || [];
  state.minutes = me.minutes || [];
  state.totals = me.totals || { xp: 0, lessons_done: 0 };
  state.ready = true;
  return true;
}

export async function loadContent() {
  const [{ paths }] = await Promise.all([contentApi.paths()]);
  state.paths = paths;
  return paths;
}

export async function loadLessons(pathId) {
  const { lessons } = await contentApi.lessons(pathId);
  state.lessons = lessons;
  return lessons;
}

export const todayMinutes = () => {
  const today = new Date().toISOString().slice(0, 10);
  const row = state.minutes.find(m => m.day === today);
  return row ? Number(row.minutes) || 0 : 0;
};

// الحفظ آمن للتكرار: السيرفر بيمنع تكرار XP لنفس الدرس.
export async function completeLesson(lessonId, { step = 4, score = 100 } = {}) {
  const { progress } = await progressApi.save(lessonId, { step, done: true, score });
  const i = state.progress.findIndex(p => p.lesson_id === progress.lesson_id);
  if (i >= 0) state.progress[i] = progress; else state.progress.push(progress);
  state.totals = {
    xp: state.progress.reduce((a, p) => a + (Number(p.xp) || 0), 0),
    lessons_done: state.progress.filter(p => p.done).length
  };
  return progress;
}

export async function addMinutes(minutes, mode = 'add') {
  const { today } = await progressApi.minutes(minutes, mode);
  const i = state.minutes.findIndex(m => m.day === today.day);
  if (i >= 0) state.minutes[i] = today; else state.minutes.unshift(today);
  return today;
}

export function signOut() {
  session.clear();
  state.user = null; state.progress = []; state.minutes = []; state.totals = { xp: 0, lessons_done: 0 };
}
