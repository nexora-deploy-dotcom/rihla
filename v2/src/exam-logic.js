// منطق الماسات والتصحيح — مطابق للمعادلة المقروءة من المنصة المرجعية.
export const RATIOS = [1, 0.8, 0.6, 0.4, 0.2];
export const MAX_DIAMONDS = 5;

export function diamondsFor(correct, total) {
  if (!total) return 0;
  if (correct >= total) return 5;
  for (let i = 1; i < RATIOS.length; i++) {
    const lo = Math.ceil(RATIOS[i] * total);
    const hi = Math.ceil(RATIOS[i - 1] * total) - 1;
    if (correct >= lo && correct <= hi) return MAX_DIAMONDS - i;
  }
  return 0;
}

export const gradeLabel = (diamond) =>
  diamond === 5 ? 'PERFECT' : diamond === 4 ? 'CLEAR' : 'RETRY';

export const passLabel = (diamond) => diamond >= 4;

// تصحيح سؤال الكود بالمخرجات، مش بمطابقة النص.
export function runJs(code) {
  const logs = [];
  const fake = { log: (...a) => logs.push(a.map(String).join(' ')) };
  try {
    new Function('console', code)(fake);
    return { ok: true, output: logs.join('\n').trim() };
  } catch (e) {
    return { ok: false, output: '', error: e.message };
  }
}

export function checkByOutput(code, expectedOutput) {
  const r = runJs(code);
  if (!r.ok) return { correct: false, reason: 'الكود وقع: ' + r.error };
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  return { correct: norm(r.output) === norm(expectedOutput), output: r.output };
}

export function compareText(code, model) {
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  return norm(code) === norm(model);
}
