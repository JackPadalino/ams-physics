// Turns a question into something a form can edit (a draft), and back again. Used by pages/editor/QuestionModal.jsx.
//   choice, guess  { rows: [{ key, text, ok, why }], after }
//   write          { min, look }
//   fill           { text (answers in [square brackets]), bank, hints }
//   drag           { rows: [{ key, name, cards }], hint, done }
import { FormProblem } from './FormProblem.js';

export const KIND_NAMES = { choice: 'Multiple choice', write: 'Written answer', fill: 'Fill in the blanks', drag: 'Drag and drop', guess: 'Guess (no right answer)' };
export const kindOf = (q) => q.predict ? 'guess' : q.type ?? 'choice';
export const cardsIn = (q, bin) => q.tiles.filter((t) => t.bin === bin).map((t) => t.text);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lines = (text) => text.split('\n').map((s) => s.trim()).filter(Boolean);
const list = (text) => text.split(',').map((s) => s.trim()).filter(Boolean);
const sentence = (q) => q.text.replace(/\[\[(\d)\]\]/g, (_, i) => `[${q.blanks[i].accept.join(', ')}]`);       // "A clap [squeezes, pushes] the air"

let lastKey = 0;
export const newChoice = (choice = {}) => ({ key: ++lastKey, text: choice.text ?? '', ok: !!choice.ok, why: choice.why ?? '' });
export const newBox = (name = '', cards = []) => ({ key: ++lastKey, name, cards: cards.join('\n') });

// ---------- question → draft (q is missing for a new question) ----------
const choiceDraft = (q) => ({ rows: (q?.choices ?? [{}, {}, {}]).map(newChoice), after: q?.after ?? '' });
const TO_DRAFT = {
  choice: choiceDraft,
  guess: choiceDraft,
  write: (q) => ({ min: String(q?.min ?? 15), look: (q?.look ?? []).join('\n') }),
  fill: (q) => ({ text: q ? sentence(q) : '', bank: (q?.bank ?? []).join(', '), hints: (q?.blanks ?? []).map((b) => b.hint).join('\n').trimEnd() }),
  drag: (q) => ({ rows: q ? q.bins.map((name, i) => newBox(name, cardsIn(q, i))) : [newBox(), newBox()], hint: q?.hint ?? '', done: q?.done ?? '' }),
};
export const toDraft = (kind, q) => TO_DRAFT[kind](q);

// ---------- draft → question ----------
// Throws a message for the teacher if something is missing. `old` is the question before it was edited.
const need = (ok, message) => { if (!ok) throw new FormProblem(message); };

function readChoices(draft) {
  const rows = draft.rows.map((r) => ({ ...r, text: r.text.trim(), why: r.why.trim() })).filter((r) => r.text || r.ok);
  need(rows.length >= 2, 'Add at least 2 choices.');
  need(rows.every((r) => r.text), 'The right answer is empty.');
  return rows;
}
const FROM_DRAFT = {
  choice(draft) {
    const rows = readChoices(draft);
    need(rows.some((r) => r.ok), 'Mark which choice is the right answer.');
    return { choices: rows.map((r) => ({ text: r.text, ...(r.ok ? { ok: true } : {}), why: r.why })) };
  },
  guess: (draft) => ({ predict: true, choices: readChoices(draft).map(({ text }) => ({ text })), after: draft.after.trim() }),
  write(draft) {
    const min = Math.round(+draft.min);
    need(min >= 1 && min <= 300, 'The fewest words can be from 1 to 300.');
    return { type: 'write', min, look: lines(draft.look) };
  },
  fill(draft) {
    const blanks = [], hints = draft.hints.split('\n').map((s) => s.trim());
    const text = draft.text.trim().replace(/\[([^[\]]*)\]/g, (_, inside) => {
      blanks.push({ accept: list(inside), hint: hints[blanks.length] ?? '' });
      return `[[${blanks.length - 1}]]`;
    });
    need(blanks.length, 'Put at least one answer in [square brackets].');
    need(blanks.length <= 10, 'One question can have up to 10 blanks.');
    need(blanks.every((b) => b.accept.length), 'One of the blanks has no answer inside its brackets.');
    const bank = list(draft.bank), inBank = (w) => bank.some((x) => x.toLowerCase() === w.toLowerCase());
    const gone = blanks.findIndex((b) => !b.accept.some(inBank));
    need(!bank.length || gone < 0, `The word bank is missing the answer to blank ${gone + 1}.`);
    return { type: 'fill', text, blanks, ...(bank.length ? { bank } : {}) };
  },
  drag(draft, old) {
    const boxes = draft.rows.map((r) => ({ name: r.name.trim(), cards: lines(r.cards) })).filter((b) => b.name || b.cards.length);
    need(boxes.length >= 2, 'Add at least 2 boxes.');
    need(boxes.every((b) => b.name), 'Give every box a name.');
    const cards = boxes.flatMap((b, bin) => b.cards.map((text) => ({ text, bin })));
    need(cards.length >= 2, 'Add at least 2 cards.');
    need(new Set(cards.map((t) => t.text.toLowerCase())).size === cards.length, 'Two cards say the same thing. Make each one different.');
    return {
      type: 'drag', ...(boxes.every((b) => b.cards.length === 1) ? { one: true } : {}),
      bins: boxes.map((b) => b.name), tiles: orderCards(boxes, cards, old), hint: draft.hint.trim(), done: draft.done.trim(),
    };
  },
};
// Keeps the old order if the boxes hold as many cards as before, so students' answers still line up. Otherwise mixes them up.
function orderCards(boxes, cards, old) {
  const fits = old && old.bins.length === boxes.length && boxes.every((b, i) => b.cards.length === cardsIn(old, i).length);
  if (!fits) return cards.map((card) => [Math.random(), card]).sort((a, b) => a[0] - b[0]).map(([, card]) => card);
  const left = boxes.map((b) => [...b.cards]);
  return old.tiles.map((t) => ({ text: left[t.bin].shift(), bin: t.bin }));
}
export const fromDraft = (kind, draft, old) => FROM_DRAFT[kind](draft, old);

// Do answers students already gave still make sense for the changed question?
export function stillFits(a, b) {
  const k = kindOf(a);
  if (k === 'choice') return a.choices.length === b.choices.length && a.choices.every((c, i) => !!c.ok === !!b.choices[i].ok);
  if (k === 'guess') return same(a.choices, b.choices);
  if (k === 'fill') return same(a.blanks.map((x) => x.accept[0]), b.blanks.map((x) => x.accept[0]));
  if (k === 'drag') return same(a.tiles.map((t) => t.bin), b.tiles.map((t) => t.bin)) && a.bins.length === b.bins.length;
  return true;
}
