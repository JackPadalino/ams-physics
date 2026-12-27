// The four kinds of question. Each has html(q, a) and answered(q, a), where `a` is the student's saved answer.
//   choice (the default)  { choices: [{ text, ok?, why }], predict?, after? }
//   write                 { type: 'write', min: fewest words, look: [things to check for] }
//                         Not marked by the app: after sending it, the student checks it against `look`.
//   fill                  { type: 'fill', text: 'A [[0]] is…', blanks: [{ accept: [...], hint }], bank?: [...] }
//   drag                  { type: 'drag', one?: true (one tile per box), bins: [...], tiles: [{ text, bin }], hint }
// Kinds that are marked keep a.ok (right now) and a.first (right on the first try).
import { stripSVG, wavePointsSVG } from './tube.js';
const FIGURES = { strip: stripSVG, points: wavePointsSVG };
const esc = (s) => (s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const note = (kind, html) => `<p class="note ${kind}">${html}</p>`;

// ---------- choice ----------
const choice = {
  answered: (q, a) => q.predict ? a.pick !== undefined : !!a.ok,
  html(q, a) {
    const right = !q.predict && a.ok, last = q.predict ? undefined : a.last;
    return `<div class="choices${q.figure === 'strip' ? ' across' : ''}">${q.choices.map((c, i) => {
      const cls = q.predict ? (a.pick === i ? 'picked' : '') : right && c.ok ? 'right' : a.tried?.includes(i) && !c.ok ? 'wrong' : '';
      return `<button class="choice ${cls}" data-key="${q.id}-${i}" data-choice="${i}" ${right || cls === 'wrong' ? 'disabled' : ''} ${q.predict ? `aria-pressed="${a.pick === i}"` : ''}>
        <span class="mark" aria-hidden="true">${cls === 'right' ? '✓' : cls === 'wrong' ? '✗' : ''}</span><span>${c.text}</span></button>`;
    }).join('')}</div><div aria-live="polite">${q.predict ? (a.pick !== undefined && q.after ? note('', q.after) : '')
      : last !== undefined ? note(right ? 'good' : 'hint', q.choices[last].why) : ''}</div>`;
  },
  pick(q, a, i) {
    if (q.predict) { a.pick = i; return; }
    a.last = i;
    if (q.choices[i].ok) { a.ok = true; a.first = !a.tried?.length; } else (a.tried ??= []).push(i);
  },
};

// ---------- write ----------
const words = (text) => (text ?? '').toLowerCase().match(/[\p{L}\p{N}’'-]+/gu) ?? [];
// long enough, and not just the same word over and over
const enough = (q, a) => { const w = words(a.text); return w.length >= q.min && new Set(w).size >= q.min * 0.6; };
const write = {
  answered: (q, a) => !!a.sent && enough(q, a),
  html: (q, a) => `<textarea rows="4" data-key="${q.id}" data-write aria-label="Your answer" ${a.sent ? '' : 'placeholder="Write in full sentences."'}>${esc(a.text)}</textarea>
    ${a.sent ? '' : `<button class="btn small" data-key="${q.id}-send" data-send>Submit answer</button>`}
    <div aria-live="polite">${a.short ? note('hint', `Say a little more. Aim for at least ${q.min} words.`) : ''}
    ${!a.sent ? '' : q.look.length ? `<div class="note look"><b>Read your answer again. Did you…</b><ul>${q.look.map((l) => `<li>${l}</li>`).join('')}</ul>You can still change it above.</div>` : note('', 'Submitted. You can still change it above.')}</div>`,
  send(q, a) { a.short = !enough(q, a); if (!a.short) a.sent = true; },
};

// ---------- fill in the blank ----------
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
const fill = {
  answered: (q, a) => !!a.ok,
  html(q, a) {
    const good = a.good ?? [], bad = a.bad ?? [];
    return `${q.bank ? `<p class="bank-words"><b>Word bank:</b> ${esc(q.bank.join(', '))}</p>` : ''}
      <p class="fill">${q.text.replace(/\[\[(\d)\]\]/g, (_, i) => `<input type="text" class="${good[i] ? 'right' : bad[i] ? 'wrong' : ''}" data-key="${q.id}-${i}" data-blank="${i}" value="${esc(a.typed?.[i])}"
        aria-label="Blank ${+i + 1}" ${bad[i] ? 'aria-invalid="true"' : ''} ${good[i] ? 'readonly' : ''} autocomplete="off" autocapitalize="none" spellcheck="false">`)}</p>
      ${a.ok ? '' : `<button class="btn small" data-key="${q.id}-check" data-check>Check</button>`}
      <div aria-live="polite">${a.ok ? note('good', 'All correct.') : bad.some(Boolean) ? note('hint', q.blanks.map((b, i) => bad[i] ? `Blank ${i + 1}: ${b.hint}` : '').filter(Boolean).join('<br>')) : ''}</div>`;
  },
  check(q, a) {
    a.good = q.blanks.map((_, i) => blankRight(q, i, a.typed?.[i]));
    a.bad = a.good.map((g) => !g);
    if (a.good.every(Boolean)) { a.ok = true; a.first = !a.missed; } else a.missed = true;
  },
};

// ---------- drag ----------
const drag = {
  answered: (q, a) => !!a.ok,
  html(q, a) {
    const place = a.place ?? {};
    const tile = (t, i) => `<button class="tile ${a.ok || a.locked?.includes(i) ? 'right' : ''}" data-key="${q.id}-${i}" data-tile="${i}" aria-pressed="${a.held === i}" ${a.ok || a.locked?.includes(i) ? 'disabled' : ''}>${t.text}</button>`;
    const left = q.tiles.map((t, i) => place[i] === undefined ? tile(t, i) : '').join('');
    return `${left ? `<div class="pile" data-bin="pile">${left}</div>` : ''}
      <div class="bins${q.one ? ' one' : ''}">${q.bins.map((b, j) => `<div class="bin" data-bin="${j}"><button class="bin-name" data-key="${q.id}-bin-${j}" ${a.ok ? 'disabled' : ''}>${b}</button>
        ${q.tiles.map((t, i) => place[i] === j ? tile(t, i) : '').join('')}</div>`).join('')}</div>
      ${a.ok ? '' : `<button class="btn small" data-key="${q.id}-check" data-check ${left ? 'disabled' : ''}>Check</button>`}
      <div aria-live="polite">${a.ok ? note('good', q.done) : a.back ? note('hint', `${a.back === 1 ? 'One was in the wrong place, so it’s' : `${a.back} were in the wrong place, so they’re`} back in the pile. ${q.hint}`) : ''}</div>`;
  },
  put(q, a, i, bin) {                           // bin: a number, or 'pile'
    a.place ??= {}; delete a.held;
    if (a.ok || a.locked?.includes(i)) return;
    if (bin === 'pile') { delete a.place[i]; return; }
    if (q.one) for (const k in a.place) if (a.place[k] === +bin && +k !== i) {
      if (a.locked?.includes(+k)) return;       // that box already has its right answer
      delete a.place[k];
    }
    a.place[i] = +bin;
  },
  check(q, a) {
    const wrong = q.tiles.map((_, i) => i).filter((i) => a.place[i] !== q.tiles[i].bin);
    a.back = wrong.length;
    a.locked = q.tiles.map((_, i) => i).filter((i) => !wrong.includes(i));
    if (!wrong.length) { a.ok = true; a.first = !a.missed; } else { a.missed = true; for (const i of wrong) delete a.place[i]; }
  },
};

const KINDS = { choice, write, fill, drag };
const kind = (q) => KINDS[q.type ?? 'choice'];
export const isAnswered = (q, a = {}) => kind(q).answered(q, a);
export const isMarked = (q) => q.type !== 'write' && !q.predict;
export { esc };

// How a lesson went: { marked, first (right on the first try), write, wrote }
export function tally(lesson, rec) {
  const qs = lesson.steps.flatMap((s) => s.questions ?? []), a = (q) => rec?.answers?.[q.id] ?? {};
  const marked = qs.filter(isMarked), write = qs.filter((q) => q.type === 'write');
  return { marked: marked.length, first: marked.filter((q) => a(q).first).length, write: write.length, wrote: write.filter((q) => isAnswered(q, a(q))).length };
}

// What a student answered, for the teacher to read
export function answerHTML(q, a = {}) {
  const none = '<p class="dim">No answer yet.</p>';
  const mark = () => a.ok ? `<em class="pill good">${a.first ? 'Right on the first try' : 'Right after another try'}</em>` : '<em class="pill">Not right yet</em>';
  if (q.type === 'write') return a.text?.trim() ? `<blockquote>${esc(a.text)}</blockquote>${a.sent ? '' : '<p class="dim">Not submitted yet.</p>'}` : none;
  if (q.type === 'fill') return a.typed ? `<p>${q.text.replace(/\[\[(\d)\]\]/g, (_, i) => `<u>${esc(a.typed[i]) || '…'}</u>`)}</p>${mark()}` : none;
  if (q.type === 'drag') return a.ok || a.missed ? mark() : none;
  if (q.predict) return a.pick === undefined ? none : `<p>${q.choices[a.pick].text}</p>`;
  if (a.last === undefined) return none;
  return `${(a.tried ?? []).map((i) => `<p class="missed">✗ ${q.choices[i].text}</p>`).join('')}${a.ok ? `<p>✓ ${q.choices[a.last].text}</p>` : ''}${mark()}`;
}

export function questionHTML(q, a = {}, n = 0) {
  return `<fieldset class="question" data-q="${q.id}"><legend>${n ? `${n}. ` : ''}${q.prompt}</legend>${q.figure ? FIGURES[q.figure]() : ''}${kind(q).html(q, a)}</fieldset>`;
}

// Listens for answers inside `box`. find(id) gives { q, a }; redraw() saves and shows the change; typed() just saves.
export function listen(box, { find, redraw, typed }) {
  const at = (el) => find(el.closest('.question').dataset.q);
  let dragged = false;
  box.addEventListener('click', (e) => {
    if (dragged || !e.target.closest('.question')) return;
    const { q, a } = at(e.target), hit = (s) => e.target.closest(s);
    if (hit('[data-choice]')) choice.pick(q, a, +hit('[data-choice]').dataset.choice);
    else if (hit('[data-send]')) write.send(q, a);
    else if (hit('[data-check]')) kind(q).check(q, a);
    // no dragging needed: click a tile, then click where it goes
    else if (hit('[data-tile]') && !(q.type === 'drag' && a.held !== undefined && a.held !== +hit('[data-tile]').dataset.tile && hit('.bin'))) {
      const i = +hit('[data-tile]').dataset.tile;
      if (a.held === i) delete a.held; else a.held = i;
    } else if (hit('[data-bin]') && a.held !== undefined) drag.put(q, a, a.held, hit('[data-bin]').dataset.bin);
    else return;
    redraw();
  });
  box.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.closest('.question')) return;
    const { a } = at(el);
    if (el.dataset.write !== undefined) a.text = el.value;
    else if (el.dataset.blank !== undefined) { (a.typed ??= [])[+el.dataset.blank] = el.value; if (a.bad) a.bad[+el.dataset.blank] = false; el.classList.remove('wrong'); }
    typed();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.dataset.blank !== undefined) { const { q, a } = at(e.target); if (!a.ok) { fill.check(q, a); redraw(); } }
  });
  box.addEventListener('pointerdown', (e) => {
    const tile = e.target.closest('.tile');
    dragged = false;
    if (!tile || tile.disabled || e.button !== 0) return;
    const { q, a } = at(tile), r = tile.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    let ghost = null, over = null;
    tile.setPointerCapture(e.pointerId);
    const under = (ev) => { const b = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-bin]'); return b && b.closest('.question') === tile.closest('.question') ? b : null; };
    const move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
        dragged = true;
        ghost = tile.cloneNode(true);
        ghost.classList.add('ghost'); ghost.removeAttribute('data-key');
        ghost.style.width = r.width + 'px';
        document.body.append(ghost);
        tile.classList.add('lifted');
      }
      ghost.style.left = ev.clientX - dx + 'px'; ghost.style.top = ev.clientY - dy + 'px';
      const b = box.getBoundingClientRect();
      if (ev.clientY > b.bottom - 40) box.scrollTop += 10; else if (ev.clientY < b.top + 40) box.scrollTop -= 10;
      const now = under(ev);
      if (now !== over) { over?.classList.remove('over'); now?.classList.add('over'); over = now; }
    };
    const end = (ev) => {
      tile.removeEventListener('pointermove', move);
      for (const n of ['pointerup', 'pointercancel']) tile.removeEventListener(n, end);
      if (!ghost) return;
      setTimeout(() => { dragged = false; });    // only the click that ends this drag is ignored
      ghost.remove(); tile.classList.remove('lifted'); over?.classList.remove('over');
      if (ev.type === 'pointerup' && over) { drag.put(q, a, +tile.dataset.tile, over.dataset.bin); redraw(); }
    };
    tile.addEventListener('pointermove', move);
    for (const n of ['pointerup', 'pointercancel']) tile.addEventListener(n, end);
  });
}
