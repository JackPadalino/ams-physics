// Each class can have its own version of a lesson. The lessons in content/ are the originals; a teacher's changes are
//   { questions: { sectionId: [questions] },              for the sections whose questions changed, in the same shape as content/
//     sections:  { sectionId: { title, text?, scene? } },  new titles, and the sections the teacher added
//     order:     [sectionId, ...] }                        if sections were added, moved or deleted
// All of it is plain text. withEdits() turns it into safe HTML, because that's what the originals are written in,
// so every page can show a lesson's words with <Html>. A section is a step in the lesson's code.
import { getEdits, newestFirst } from './firebase.js';
import { esc } from './html.js';

const safe = (s) => esc(s).replace(/\n/g, '<br>');
// A teacher's question, made safe to put on the page, with the messages they left empty filled in
function ready(q) {
  const out = { ...q, prompt: safe(q.prompt) };
  if (q.type === 'write') return { ...out, look: q.look.map(safe) };
  if (q.type === 'fill') return { ...out, text: safe(q.text), blanks: q.blanks.map((b) => ({ ...b, hint: safe(b.hint) || 'Read the sentence again. What fits here?' })) };
  if (q.type === 'drag') return { ...out, bins: q.bins.map(safe), tiles: q.tiles.map((t) => ({ ...t, text: safe(t.text) })), hint: safe(q.hint), done: safe(q.done) || 'All correct.' };
  return { ...out, after: safe(q.after), choices: q.choices.map((c) => ({ ...c, text: safe(c.text), why: safe(c.why) || (c.ok ? 'Correct.' : 'Not quite. Try another one.') })) };
}
const paragraphs = (text) => (text ?? '').split(/\n+/).filter((t) => t.trim()).map((t) => `<p>${safe(t)}</p>`).join('');

// What a teacher's own section can show next to its words
const flat = { mode: 'horizontal', particles: true, bubble: false, listeners: [], camera: [0, 15, 7], speed: 0.6 };
export const SCENES = {
  none: { name: 'Nothing, just the words and questions', view: 'none' },
  clap: { name: 'Person clapping, from above', scene: { source: 'person', ...flat }, controls: ['clap', 'freeze', 'particles', 'speed'] },
  bubble: { name: 'Person clapping, with six listeners and wave bubbles', scene: { source: 'person', mode: 'volume', particles: false, bubble: true, listeners: ['Red', 'Purple', 'Teal', 'Blue', 'Pink', 'Green'], camera: [3, 13.5, 17.2], speed: 0.6 }, controls: ['clap', 'freeze', 'particles', 'speed'] },
  speaker: { name: 'Speaker playing a tone, from above', scene: { source: 'speaker', ...flat }, controls: ['tone', 'freeze', 'particles'] },
  tube: { name: 'Tube of air with its graph', view: 'tube', controls: ['freeze'] },
};
export function withEdits(l, edits) {
  if (!edits) return l;
  const { questions = {}, sections = {}, order = l.steps.map((s) => s.id) } = edits;
  const steps = order.map((id) => {
    const s = l.steps.find((x) => x.id === id), own = sections[id], qs = questions[id]?.map(ready);
    if (s) return { ...s, title: own?.title ?? s.title, ...(qs ? { questions: qs } : {}), ...(qs && s.quiz ? { body: '<p>Answer every question to finish the lesson.</p>' } : {}) };      // the original says how many there are
    return own && { id, title: own.title, body: paragraphs(own.text), questions: qs ?? [], ...SCENES[own.scene] };
  }).filter(Boolean);
  return { ...l, steps, original: l.steps.map((s) => s.id) };
}
// A student's record says where they are as a number, and `order` lists the sections there were at the time. If the
// sections have changed since, this finds the same place in the new order (or the closest section before it).
export function fit(l, rec) {
  if (!rec) return rec;
  const now = l.steps.map((s) => s.id), was = rec.order ?? l.original ?? now;
  if (was.join() === now.join()) return rec;
  const find = (i) => { for (let k = Math.min(i, was.length - 1); k >= 0; k--) { const at = now.indexOf(was[k]); if (at >= 0) return at; } return 0; };
  return { ...rec, step: find(rec.step), reached: rec.done ? now.length - 1 : find(rec.reached), order: now };
}

// For the teacher's pages: gives a function that takes a student's uid and returns the lesson as that student sees it
export async function lessonsFor(l, id, members, uids) {
  const inClass = {};        // someone in more than one class gets the version from the class they joined last
  for (const m of newestFirst(members)) inClass[m.uid] ??= m.classId;
  const ids = [...new Set(uids.map((u) => inClass[u]).filter(Boolean))], lessons = {};
  await Promise.all(ids.map(async (c) => { lessons[c] = withEdits(l, (await getEdits(c))[id]); }));
  return (uid) => lessons[inClass[uid]] ?? l;
}
