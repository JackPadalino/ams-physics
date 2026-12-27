// Where a teacher changes a class's version of a lesson: its sections, and the questions in each one.
// Every change saves right away. versions.js says how the changes are stored.
import { getClasses, getEdits, putEdits } from './firebase.js';
import { esc } from './questions.js';
import { SCENES } from './versions.js';
import { popup, areYouSure } from './popup.js';
import { classLabel } from './teacher.js';

const KINDS = { choice: 'Multiple choice', write: 'Written answer', fill: 'Fill in the blanks', drag: 'Drag and drop', guess: 'Guess (no right answer)' };
const kindOf = (q) => q.predict ? 'guess' : q.type ?? 'choice';
const lines = (text) => text.split('\n').map((s) => s.trim()).filter(Boolean);
const list = (text) => text.split(',').map((s) => s.trim()).filter(Boolean);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const newId = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const inBox = (q, i) => q.tiles.filter((t) => t.bin === i).map((t) => t.text);
const sentence = (q) => q.text.replace(/\[\[(\d)\]\]/g, (_, i) => `[${q.blanks[i].accept.join(', ')}]`);       // "A clap [squeezes, pushes] the air"

// ---------- the page ----------
export async function editPage(box, units, teacherId, classId, lessonId) {
  const [unitId, slug] = (lessonId ?? '').split('/'), l = units.find((u) => u.id === unitId)?.lessons.find((x) => x.id === slug && !x.soon);
  const [classes, edits] = await Promise.all([getClasses(teacherId), getEdits(classId)]), c = classes.find((x) => x.id === classId);
  if (!c || !l) { box.innerHTML = '<p class="lead">That class or lesson wasn’t found.</p><p><a href="#/teacher">Back to my classes</a></p>'; return; }
  let e = edits[lessonId] ?? {};
  const ids = l.steps.map((s) => s.id), first = (id) => l.steps.find((s) => s.id === id), order = () => e.order ?? ids;
  const original = (id) => first(id)?.questions ?? [], now = (id) => e.questions?.[id] ?? original(id), title = (id) => e.sections?.[id]?.title ?? first(id).title, others = classes.filter((x) => x.id !== classId);

  // Saves only what's different from the original lesson
  async function save({ order: o = ids, questions = {}, sections = {} }) {
    const next = {}, keep = (from, test) => Object.fromEntries(Object.entries(from).filter(([id, x]) => o.includes(id) && test(id, x)));
    const qs = keep(questions, (id, x) => !same(x, original(id))), secs = keep(sections, (id, x) => !first(id) || x.title !== first(id).title);
    if (!same(o, ids)) next.order = o;
    if (Object.keys(qs).length) next.questions = qs;
    if (Object.keys(secs).length) next.sections = secs;
    await putEdits(classId, lessonId, next);
    e = next; draw();
  }
  const setStep = (id, questions) => save({ ...e, questions: { ...e.questions, [id]: questions } });
  const swap = (all, n, to) => { const next = [...all]; [next[n], next[to]] = [next[to], next[n]]; return next; };
  function draw() {
    const changed = Object.keys(e).length > 0;
    box.innerHTML = `<p class="back"><a href="#/teacher/class/${classId}/${lessonId}">← ${esc(classLabel(c))}</a></p>
      <header class="dash-head"><div class="eyebrow">Edit lesson · ${esc(classLabel(c))}</div><h1>${l.title}</h1>
        ${changed ? '<button class="btn" id="original">Use the original lesson</button>' : ''}${others.length ? '<button class="btn" id="copy">Copy to another class</button>' : ''}<a class="btn yellow" href="#/${lessonId}/${classId}">Preview</a></header>
      <p class="how">Changes save right away, for ${esc(classLabel(c))} only. Students see them the next time they open the lesson.</p>
      <p class="note hint" role="alert" hidden></p>
      ${order().map((id, i, all) => `<section class="box edit-step" data-step="${i}"><div class="edit-head"><h2>${i + 1}. ${esc(title(id))} ${!first(id) ? '<em class="pill changed">Added</em>' : e.questions?.[id] || e.sections?.[id] ? '<em class="pill changed">Changed</em>' : ''}</h2>
          <div class="edit-do"><button class="btn small" data-do="section">${first(id) ? 'Edit title' : 'Edit section'}</button><button class="btn small" data-do="section-up" aria-label="Move this section up" ${i ? '' : 'disabled'}>↑</button><button class="btn small" data-do="section-down" aria-label="Move this section down" ${i < all.length - 1 ? '' : 'disabled'}>↓</button><button class="btn small" data-do="section-delete" ${all.length > 1 ? '' : 'disabled'}>Delete section</button></div></div>
        ${first(id) ? '' : `<p class="edit-text">${esc(e.sections[id].text) || '<span class="dim">No text yet.</span>'}</p><p class="dim">Shows: ${SCENES[e.sections[id].scene].name}</p>`}
        ${now(id).map((q, n) => `<article class="edit-q" data-n="${n}"><div><em class="pill">${KINDS[kindOf(q)]}</em>${q.figure ? ' <em class="pill">Has a picture</em>' : ''}<h3>${esc(q.prompt)}</h3>${summary(q)}</div>
          <div class="edit-do"><button class="btn small" data-do="edit">Edit</button><button class="btn small" data-do="up" aria-label="Move up" ${n ? '' : 'disabled'}>↑</button><button class="btn small" data-do="down" aria-label="Move down" ${n < now(id).length - 1 ? '' : 'disabled'}>↓</button><button class="btn small" data-do="delete">Delete</button></div></article>`).join('')
          || '<p class="dim">No questions in this section.</p>'}
        <button class="btn" data-do="add">+ Add a question</button></section>`).join('')}
      <button class="btn yellow" id="add-section">+ Add a section</button>`;
    const oops = box.querySelector('[role=alert]');
    if (changed) box.querySelector('#original').onclick = () => areYouSure('Use the original lesson?', `Every section and question you added or changed in this lesson for ${classLabel(c)} will be erased. This can’t be undone.`, 'Erase my changes', () => save({}));
    if (others.length) box.querySelector('#copy').onclick = () => copyTo(others, lessonId, e);
    box.querySelector('#add-section').onclick = () => sectionPopup({ after: order().map((id, i) => `${i + 1}. ${title(id)}`) }, async (made, at) => {
      const id = newId(), next = [...order()];
      next.splice(at, 0, id);
      await save({ ...e, order: next, sections: { ...e.sections, [id]: made } });
      box.querySelector(`[data-step="${at}"]`).scrollIntoView({ block: 'center' });
    });
    for (const part of box.querySelectorAll('[data-step]')) part.onclick = async (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      const i = +part.dataset.step, id = order()[i], qs = now(id), n = +b.closest('[data-n]')?.dataset.n, q = qs[n], what = b.dataset.do;
      if (what === 'add') questionPopup(null, (made) => setStep(id, [...now(id), made]));
      if (what === 'edit') questionPopup(q, (made) => setStep(id, now(id).map((x, k) => k === n ? made : x)));
      if (what === 'delete') areYouSure('Delete this question?', `“${q.prompt}” Students in ${classLabel(c)} won’t see it anymore, and you won’t see their answers to it.`, 'Delete question', () => setStep(id, now(id).filter((_, k) => k !== n)));
      if (what === 'section') sectionPopup({ title: title(id), ...(first(id) ? { fixed: true } : e.sections[id]) }, (made) => save({ ...e, sections: { ...e.sections, [id]: made } }));
      if (what === 'section-delete') areYouSure('Delete this section?', `“${title(id)}” and its ${qs.length === 1 ? 'question' : `${qs.length} questions`} will be taken out of the lesson for ${classLabel(c)}, and you won’t see students’ answers to them.`, 'Delete section', () => save({ ...e, order: order().filter((x) => x !== id) }));
      if (/up$|down$/.test(what)) {
        const whole = what.startsWith('section'), by = what.endsWith('up') ? -1 : 1, to = (whole ? i : n) + by;
        for (const x of box.querySelectorAll('button')) x.disabled = true;
        try { await (whole ? save({ ...e, order: swap(order(), i, to) }) : setStep(id, swap(qs, n, to))); } catch (err) { console.warn(err); draw(); const o = box.querySelector('[role=alert]'); o.textContent = 'That didn’t save. Check your internet and try again.'; o.hidden = false; o.scrollIntoView({ block: 'center' }); return; }
        const card = box.querySelector(whole ? `[data-step="${to}"]` : `[data-step="${i}"] [data-n="${to}"]`);
        (card.querySelector(`[data-do=${what}]:not(:disabled)`) ?? card.querySelector(`[data-do=${whole ? 'section' : 'edit'}]`)).focus({ preventScroll: true });
        if (whole) card.scrollIntoView({ block: 'nearest' });
      }
    };
    oops.hidden = true;
  }
  draw();
}
// What a question's answers look like in the list
function summary(q) {
  const k = kindOf(q);
  if (k === 'write') return `<p>At least ${q.min} words</p>`;
  if (k === 'fill') return `<p>${esc(q.text).replace(/\[\[(\d)\]\]/g, (_, i) => `<u><b>${esc(q.blanks[i].accept[0])}</b></u>`)}</p>`;
  if (k === 'drag') return `<ul>${q.bins.map((b, i) => `<li><b>${esc(b)}:</b> ${esc(inBox(q, i).join(', ')) || 'nothing'}</li>`).join('')}</ul>`;
  return `<ul>${q.choices.map((x) => `<li class="${x.ok ? 'yes' : ''}">${x.ok ? '✓' : '○'} ${esc(x.text)}</li>`).join('')}</ul>`;
}

// ---------- picking classes ----------
function copyTo(others, lessonId, edits) {
  const d = popup(`<h2 id="modal-title">Copy to another class</h2><p>These classes will get the same sections and questions for this lesson. It replaces any changes they already have.</p>
    <form>${others.map((c) => `<label class="tickbox"><input type="checkbox" value="${c.id}"> <span>${esc(classLabel(c))}</span></label>`).join('')}
    <p class="note hint" role="alert" hidden></p><div class="modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Copy lesson</button></div></form>`);
  const form = d.querySelector('form'), oops = d.querySelector('[role=alert]'), go = d.querySelector('.primary');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const ids = [...form.querySelectorAll(':checked')].map((x) => x.value), fail = (text) => { oops.textContent = text; oops.hidden = false; go.disabled = false; };
    if (!ids.length) return fail('Choose at least one class.');
    go.disabled = true; oops.hidden = true;
    try { await Promise.all(ids.map((id) => putEdits(id, lessonId, edits))); } catch (err) { console.warn(err); return fail('That didn’t work. Check your internet and try again.'); }
    d.innerHTML = `<h2 id="modal-title">Copied</h2><p>${ids.length === 1 ? '1 class has' : `${ids.length} classes have`} this version of the lesson now.</p><div class="modal-actions"><button class="btn primary" data-close autofocus>Done</button></div>`;
    d.querySelector('button').focus();
  };
}
// From a lesson page: which class's questions should change?
export async function pickClass(teacherId, lessonId) {
  const d = popup('<h2 id="modal-title">Edit lesson</h2><p>Loading your classes…</p><div class="modal-actions"><button class="btn" data-close>Cancel</button></div>'), p = d.querySelector('p');
  try {
    const classes = await getClasses(teacherId);
    p.innerHTML = classes.length ? 'Each class has its own version of the lesson. Which class do you want to change?' : 'Each class has its own version of the lesson, so make a class first.';
    p.insertAdjacentHTML('afterend', `<div class="opts">${classes.map((c) => `<a class="btn" href="#/teacher/class/${c.id}/${lessonId}/edit">${esc(classLabel(c))}</a>`).join('') || '<a class="btn primary" href="#/teacher">Go to My classes</a>'}</div>`);
  } catch (err) { console.warn(err); p.textContent = 'Couldn’t load your classes. Check your internet and try again.'; }
}

// ---------- one section ----------
// s: { title, text, scene } to change one, with `fixed` for an original section, where only the title changes.
// For a new one, `after` lists the sections it could go after. save(section, position) does the work.
function sectionPopup(s, save) {
  const d = popup(`<h2 id="modal-title">${s.after ? 'New section' : s.fixed ? 'Edit title' : 'Edit section'}</h2><form novalidate>
    <label>Title <input name="heading" maxlength="80" value="${esc(s.title)}" autocomplete="off" autofocus></label>
    ${s.fixed ? '' : `<label>Text (optional)<textarea name="text" rows="5" placeholder="What students should read or do in this section">${esc(s.text)}</textarea></label>
    <label>Next to the text, show <select name="scene">${Object.entries(SCENES).map(([k, x]) => `<option value="${k}" ${k === s.scene ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>`}
    ${s.after ? `<label>Where it goes <select name="at"><option value="0">First</option>${s.after.map((t, i) => `<option value="${i + 1}" ${i === s.after.length - 1 ? 'selected' : ''}>After ${esc(t)}</option>`).join('')}</select></label>` : ''}
    <p class="note hint" role="alert" hidden></p><div class="modal-actions"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary">${s.after ? 'Add section' : 'Save'}</button></div></form>`, 'wide');
  const f = d.querySelector('form'), oops = d.querySelector('[role=alert]'), go = d.querySelector('.primary');
  guard(d, f);
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const fail = (text) => { oops.textContent = text; oops.hidden = false; go.disabled = false; }, title = f.heading.value.trim();
    if (!title) { f.heading.focus(); return fail('Give the section a title.'); }
    go.disabled = true; oops.hidden = true;
    try { await save({ title, ...(s.fixed ? {} : { text: f.text.value.trim(), scene: f.scene.value }) }, +f.at?.value); d.close(); }
    catch (err) { console.warn(err); fail('That didn’t save. Check your internet and try again.'); }
  };
}
// Asks before closing a pop-up with unsaved typing in it. Returns a function that says whether anything was changed.
function guard(d, f) {
  let touched = false;
  const leaving = () => !touched || confirm('Close without saving? Your changes will be lost.');
  f.addEventListener('input', () => { touched = true; });
  d.addEventListener('cancel', (e) => { if (!leaving()) e.preventDefault(); });
  f.querySelector('[data-cancel]').onclick = () => { if (leaving()) d.close(); };
  return () => touched;
}

// ---------- one question ----------
const choiceRow = (c = {}, guess) => guess ? `<div class="opt"><input name="text" value="${esc(c.text)}" placeholder="Choice" aria-label="Choice"><button type="button" class="btn small" data-less aria-label="Remove this choice">✕</button></div>`
  : `<div class="opt marked"><input type="radio" name="right" ${c.ok ? 'checked' : ''} aria-label="This is the right answer"><input name="text" value="${esc(c.text)}" placeholder="Choice" aria-label="Choice"><button type="button" class="btn small" data-less aria-label="Remove this choice">✕</button>
    <input class="sub" name="why" value="${esc(c.why)}" placeholder="What to tell students who pick this (optional)" aria-label="What to tell students who pick this"></div>`;
const boxRow = (name = '', cards = []) => `<div class="opt"><input name="text" value="${esc(name)}" placeholder="Box name" aria-label="Box name"><button type="button" class="btn small" data-less aria-label="Remove this box">✕</button>
    <textarea name="cards" rows="${Math.max(2, cards.length)}" placeholder="Cards that belong here, one on each line" aria-label="Cards that belong in this box">${esc(cards.join('\n'))}</textarea></div>`;
const FIELDS = {
  choice: (q) => `<h3>Choices</h3><small>Mark the right answer with the circle on its left.</small><div class="opts">${(q?.choices ?? [{}, {}, {}]).map((c) => choiceRow(c)).join('')}</div><button type="button" class="btn small" data-more>+ Add a choice</button>`,
  guess: (q) => `<h3>Choices</h3><div class="opts">${(q?.choices ?? [{}, {}, {}]).map((c) => choiceRow(c, true)).join('')}</div><button type="button" class="btn small" data-more>+ Add a choice</button>
    <label>After they pick (optional) <input name="after" value="${esc(q?.after)}"></label>`,
  write: (q) => `<label>Fewest words <input class="short" name="min" type="number" min="1" max="300" value="${q?.min ?? 15}"></label>
    <label>Did you… (optional)<textarea name="look" rows="3" placeholder="say what sound needs to travel?">${esc((q?.look ?? []).join('\n'))}</textarea><small>One on each line. Students check their answer against this list after they submit it.</small></label>`,
  fill: (q) => `<label>Sentence<textarea name="text" rows="4" placeholder="Sound travels through the air as a [wave, sound wave].">${q ? esc(sentence(q)) : ''}</textarea><small>Put each answer in [square brackets]. To accept more than one answer, separate them with commas.</small></label>
    <label>Word bank (optional) <input name="bank" value="${esc((q?.bank ?? []).join(', '))}" placeholder="wave, particle, echo"><small>Separate the words with commas.</small></label>
    <label>Hints (optional)<textarea name="hints" rows="3">${esc((q?.blanks ?? []).map((b) => b.hint).join('\n').trimEnd())}</textarea><small>One line for each blank, in order. Students see it when that blank is wrong.</small></label>`,
  drag: (q) => `<h3>Boxes</h3><small>Students drag each card to its box. To have them put things in order, name the boxes 1st, 2nd, 3rd and put one card in each.</small>
    <div class="opts">${q ? q.bins.map((b, i) => boxRow(b, inBox(q, i))).join('') : boxRow() + boxRow()}</div><button type="button" class="btn small" data-more>+ Add a box</button>
    <label>Hint when something is wrong (optional) <input name="hint" value="${esc(q?.hint)}"></label><label>Message when it’s all right (optional) <input name="done" value="${esc(q?.done)}"></label>`,
};
// Turns what was typed into a question. Throws a message for the teacher if something is missing.
const need = (ok, message) => { if (!ok) throw message; };
const READ = {
  choice(f, guess) {
    const rows = [...f.querySelectorAll('.opt')].map((r) => ({ text: r.querySelector('[name=text]').value.trim(), ok: r.querySelector('[type=radio]')?.checked, why: r.querySelector('[name=why]')?.value.trim() })).filter((r) => r.text || r.ok);
    need(rows.length >= 2, 'Add at least 2 choices.');
    need(rows.every((r) => r.text), 'The right answer is empty.');
    if (guess) return { predict: true, choices: rows.map(({ text }) => ({ text })), after: f.after.value.trim() };
    need(rows.some((r) => r.ok), 'Mark which choice is the right answer.');
    return { choices: rows.map((r) => ({ text: r.text, ...(r.ok ? { ok: true } : {}), why: r.why })) };
  },
  guess: (f) => READ.choice(f, true),
  write(f) {
    const min = Math.round(+f.min.value);
    need(min >= 1 && min <= 300, 'The fewest words can be from 1 to 300.');
    return { type: 'write', min, look: lines(f.look.value) };
  },
  fill(f) {
    const blanks = [], hints = f.hints.value.split('\n').map((s) => s.trim()), text = f.text.value.trim().replace(/\[([^[\]]*)\]/g, (_, inside) => { blanks.push({ accept: list(inside), hint: hints[blanks.length] ?? '' }); return `[[${blanks.length - 1}]]`; });
    need(blanks.length, 'Put at least one answer in [square brackets].');
    need(blanks.length <= 10, 'One question can have up to 10 blanks.');
    need(blanks.every((b) => b.accept.length), 'One of the blanks has no answer inside its brackets.');
    const bank = list(f.bank.value), has = (w) => bank.some((x) => x.toLowerCase() === w.toLowerCase()), gone = blanks.findIndex((b) => !b.accept.some(has));
    need(!bank.length || gone < 0, `The word bank is missing the answer to blank ${gone + 1}.`);
    return { type: 'fill', text, blanks, ...(bank.length ? { bank } : {}) };
  },
  drag(f, old) {
    const rows = [...f.querySelectorAll('.opt')].map((r) => ({ name: r.querySelector('[name=text]').value.trim(), cards: lines(r.querySelector('[name=cards]').value) })).filter((r) => r.name || r.cards.length);
    need(rows.length >= 2, 'Add at least 2 boxes.');
    need(rows.every((r) => r.name), 'Give every box a name.');
    const cards = rows.flatMap((r, bin) => r.cards.map((text) => ({ text, bin })));
    need(cards.length >= 2, 'Add at least 2 cards.');
    need(new Set(cards.map((t) => t.text.toLowerCase())).size === cards.length, 'Two cards say the same thing. Make each one different.');
    // keep the old order if the boxes hold as many cards as before, so students' answers still line up; otherwise mix the cards up
    const left = rows.map((r) => [...r.cards]), fits = old && old.bins.length === rows.length && rows.every((r, i) => r.cards.length === inBox(old, i).length);
    const tiles = fits ? old.tiles.map((t) => ({ text: left[t.bin].shift(), bin: t.bin })) : cards.map((t) => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return { type: 'drag', ...(rows.every((r) => r.cards.length === 1) ? { one: true } : {}), bins: rows.map((r) => r.name), tiles, hint: f.hint.value.trim(), done: f.done.value.trim() };
  },
};
// Do answers students already gave still make sense for the changed question?
function stillFits(a, b) {
  const k = kindOf(a);
  if (k === 'choice') return a.choices.length === b.choices.length && a.choices.every((c, i) => !!c.ok === !!b.choices[i].ok);
  if (k === 'guess') return same(a.choices, b.choices);
  if (k === 'fill') return same(a.blanks.map((x) => x.accept[0]), b.blanks.map((x) => x.accept[0]));
  if (k === 'drag') return same(a.tiles.map((t) => t.bin), b.tiles.map((t) => t.bin)) && a.bins.length === b.bins.length;
  return true;
}
function questionPopup(q, save) {
  const d = popup(`<h2 id="modal-title">${q ? 'Edit question' : 'New question'}</h2><form novalidate>
    ${q ? `<small>${KINDS[kindOf(q)]}${q.figure ? '. The picture stays with this question.' : ''}</small>` : `<label>Kind of question <select name="kind">${Object.entries(KINDS).map(([k, name]) => `<option value="${k}">${name}</option>`).join('')}</select></label>`}
    <label>Question<textarea name="prompt" rows="2" autofocus>${esc(q?.prompt)}</textarea></label><div data-fields></div>
    ${q ? '<label class="tickbox"><input type="checkbox" name="fresh"> <span>Ask students who already answered to answer again<small>This always happens if you change the right answer, or how many choices, blanks, boxes or cards there are.</small></span></label>' : ''}
    <p class="note hint" role="alert" hidden></p><div class="modal-actions"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary">${q ? 'Save question' : 'Add question'}</button></div></form>`, 'wide');
  const f = d.querySelector('form'), fields = d.querySelector('[data-fields]'), oops = d.querySelector('[role=alert]'), go = d.querySelector('.primary');
  const touched = guard(d, f), changed = () => f.dispatchEvent(new Event('input'));
  const kind = () => q ? kindOf(q) : f.kind.value, fill = () => { fields.innerHTML = FIELDS[kind()](q); };
  fill();
  if (!q) f.kind.onchange = fill;
  f.onkeydown = (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); };     // Enter shouldn't save a half-written question
  fields.onclick = (e) => {
    const rows = fields.querySelector('.opts');
    if (e.target.closest('[data-less]')) { changed(); e.target.closest('.opt').remove(); }
    if (e.target.closest('[data-more]')) { changed(); rows.insertAdjacentHTML('beforeend', kind() === 'drag' ? boxRow() : choiceRow({}, kind() === 'guess')); rows.lastElementChild.querySelector('[name=text]').focus(); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    if (q && !touched()) return d.close();
    const fail = (text) => { oops.textContent = text; oops.hidden = false; go.disabled = false; oops.scrollIntoView({ block: 'nearest' }); };
    let made;
    try {
      need(f.prompt.value.trim(), 'Write the question first.');
      made = { id: q?.id ?? newId(), prompt: f.prompt.value.trim(), ...(q?.figure ? { figure: q.figure } : {}), ...READ[kind()](f, kind() === 'drag' ? q : undefined) };
    } catch (message) { if (typeof message !== 'string') throw message; return fail(message); }
    if (q && (f.fresh.checked || !stillFits(q, made))) made.id = newId();        // a new id, so the old answers no longer count
    go.disabled = true; oops.hidden = true;
    try { await save(made); d.close(); } catch (err) { console.warn(err); fail('That didn’t save. Check your internet and try again.'); }
  };
}
