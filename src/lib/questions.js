// The rules for the four kinds of question: when one counts as answered, and what an answer does.
// `q` is the question and `a` is the student's saved answer. The components that show them are in pages/lesson/questions/.
//   choice (the default)  { choices: [{ text, ok?, why }], predict?, after? }
//   write                 { type: 'write', min: fewest words, look: [things to check for] }
//                         Not marked by the app: after sending it, the student checks it against `look`.
//   fill                  { type: 'fill', text: 'A [[0]] is…', blanks: [{ accept: [...], hint }], bank?: [...] }
//   drag                  { type: 'drag', one?: true (one tile per box), bins: [...], tiles: [{ text, bin }], hint, done }
// Kinds that are marked keep a.ok (right now) and a.first (right on the first try).
// The functions that change `a` do it in place, so call them inside changeRecord (lib/progress.js).

// ---------- choice: a.pick (a guess), or a.last and a.tried ----------
export function pickChoice(q, a, i) {
  if (q.predict) { a.pick = i; return; }
  a.last = i;
  if (q.choices[i].ok) { a.ok = true; a.first = !a.tried?.length; } else (a.tried ??= []).push(i);
}

// ---------- write: a.text, a.sent, a.short ----------
const words = (text) => (text ?? '').toLowerCase().match(/[\p{L}\p{N}’'-]+/gu) ?? [];
// long enough, and not just the same word over and over
const enough = (q, a) => { const w = words(a.text); return w.length >= q.min && new Set(w).size >= q.min * 0.6; };
export function sendWriting(q, a) {
  a.short = !enough(q, a);
  if (!a.short) a.sent = true;
}

// ---------- fill in the blanks: a.typed, a.good, a.bad ----------
// just the letters and numbers, so capitals and punctuation don't matter (but 3.5 and -5 keep their marks)
const plain = (s) => (s ?? '').toLowerCase().replace(/[^\p{L}\p{N} .-]/gu, '').replace(/[.-](?!\d)/g, '').replace(/\s+/g, ' ').trim();
function typos(a, b) {                          // how many letters apart two words are
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
function blankRight(q, i, typed) {
  const t = plain(typed), fits = (b) => b.accept.some((w) => plain(w) === t);
  if (!t) return false;
  if (fits(q.blanks[i])) return true;
  if (q.blanks.some((b) => fits(b)) || q.bank?.some((w) => plain(w) === t)) return false;      // a real word, in the wrong place
  return q.blanks[i].accept.some((w) => w.length >= 8 && !/\d/.test(w + t) && typos(plain(w), t) <= 2);    // forgive small spelling slips
}
export function checkBlanks(q, a) {
  a.good = q.blanks.map((_, i) => blankRight(q, i, a.typed?.[i]));
  a.bad = a.good.map((g) => !g);
  if (a.good.every(Boolean)) { a.ok = true; a.first = !a.missed; } else a.missed = true;
}
// The sentence in pieces. Every other piece is the number of a blank: ['A ', 0, ' is a ', 1, '.']
export const sentencePieces = (text) => text.split(/\[\[(\d)\]\]/).map((piece, i) => i % 2 ? +piece : piece);

// ---------- drag and drop: a.place { tile: box }, a.held (picked up by a click), a.locked, a.back ----------
export function placeTile(q, a, i, bin) {          // bin: a number, or 'pile'
  a.place ??= {};
  delete a.held;
  if (a.ok || a.locked?.includes(i)) return;
  if (bin === 'pile') { delete a.place[i]; return; }
  if (q.one) for (const k in a.place) if (a.place[k] === bin && +k !== i) {
    if (a.locked?.includes(+k)) return;            // that box already has its right answer
    delete a.place[k];
  }
  a.place[i] = bin;
}
export function checkTiles(q, a) {
  const all = q.tiles.map((_, i) => i), wrong = all.filter((i) => a.place?.[i] !== q.tiles[i].bin);
  a.back = wrong.length;
  a.locked = all.filter((i) => !wrong.includes(i));
  if (!wrong.length) { a.ok = true; a.first = !a.missed; } else { a.missed = true; for (const i of wrong) delete a.place[i]; }
}

// ---------- every kind ----------
export function isAnswered(q, a = {}) {
  if (q.type === 'write') return !!a.sent && enough(q, a);
  return q.predict ? a.pick !== undefined : !!a.ok;
}
export const isMarked = (q) => q.type !== 'write' && !q.predict;

// How a lesson went: { marked, first (right on the first try), write, wrote }
export function tally(lesson, rec) {
  const qs = lesson.steps.flatMap((s) => s.questions ?? []), a = (q) => rec?.answers?.[q.id] ?? {};
  const marked = qs.filter(isMarked), write = qs.filter((q) => q.type === 'write');
  return { marked: marked.length, first: marked.filter((q) => a(q).first).length, write: write.length, wrote: write.filter((q) => isAnswered(q, a(q))).length };
}
