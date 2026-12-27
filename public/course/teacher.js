// The teacher's pages: their classes, one class's dashboard, and one student's answers.
// They're laid out like the AMS SWE dashboard.
import { getEveryone, getWork, getProfile, deleteWork, getClasses, getMembers, createClass, renameClass, deleteClass, removeMember, STUDENT_PASSWORD } from './firebase.js';
import { answerHTML, esc, isAnswered, isMarked, tally } from './questions.js';

const when = (at) => at ? new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
const day = (at) => at ? new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
const lastName = (p) => (p.displayName ?? '').trim().split(/\s+/).reverse().join(' ').toLowerCase();
const byName = (a, b) => lastName(a).localeCompare(lastName(b));
const ready = (units) => units.flatMap((u) => u.lessons.filter((l) => !l.soon).map((l) => ({ u, l, id: `${u.id}/${l.id}` })));
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const period = (p) => /^\d/.test(p) ? `Period ${p}` : p;           // "3" reads as "Period 3", but "Period 3" and "Lunch" stay as typed
export const classLabel = (c) => `${c.name}, ${period(c.period)}`;
const getStudents = async () => (await getEveryone()).filter((p) => p.role === 'student').sort(byName);

const userName = (p) => (p.email ?? '').split('@')[0];
const COLORS = ['c-orange', 'c-blue', 'c-violet'];

// ---------- pop-ups ----------
// Opens a pop-up over the page. Escape and [data-close] buttons close it. Returns the <dialog>.
function popup(html) {
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.setAttribute('aria-labelledby', 'modal-title');
  d.innerHTML = html;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) d.close(); });
  document.body.append(d);
  d.showModal();
  addEventListener('hashchange', () => d.close(), { once: true });       // going to another page closes it
  return d;
}
// Asks "are you sure?", then does it. Cancel is focused first, because it's the safe choice.
function areYouSure(title, message, button, work) {
  const d = popup(`<h2 id="modal-title">${esc(title)}</h2><p>${esc(message)}</p><p class="note hint" role="alert" hidden></p>
    <div class="modal-actions"><button class="btn" data-close autofocus>Cancel</button><button class="btn danger-btn" data-go>${button}</button></div>`);
  const go = d.querySelector('[data-go]'), oops = d.querySelector('[role=alert]');
  go.onclick = async () => {
    go.disabled = true; oops.hidden = true;
    try { await work(); d.close(); }
    catch (err) { console.warn(err); oops.textContent = 'That didn’t work. Check your internet and try again.'; oops.hidden = false; go.disabled = false; }
  };
}
// The pop-up for making a class, or for changing one (when c has an id). save(name, period) does the work.
function classPopup(c, save) {
  const d = popup(`<h2 id="modal-title">${c.id ? 'Class settings' : 'New class'}</h2>
    <form class="class-form" novalidate><label>Class name <input name="title" maxlength="60" value="${esc(c.name)}" placeholder="Physics" autocomplete="off" autofocus></label>
    <label>Period <input name="period" maxlength="20" value="${esc(c.period)}" placeholder="3" autocomplete="off"></label>
    <p class="note hint" role="alert" hidden></p>
    <div class="modal-actions">${c.id ? '<button type="button" class="linkish danger" data-delete>Delete this class</button>' : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn primary">${c.id ? 'Save changes' : 'Create class'}</button></div></form>`);
  const form = d.querySelector('form'), oops = form.querySelector('[role=alert]'), go = form.querySelector('.primary');
  const fail = (text, field) => { oops.textContent = text; oops.hidden = false; go.disabled = false; field?.focus(); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const name = form.title.value.trim(), per = form.period.value.trim();
    if (!name) return fail('Give the class a name.', form.title);
    if (!per) return fail('Add the period.', form.period);
    go.disabled = true; oops.hidden = true;
    try { await save(name, per); d.close(); } catch (err) { console.warn(err); fail('That didn’t save. Check your internet and try again.'); }
  };
  return d;
}

// ---------- pieces of the dashboard ----------
const tile = (value, label, color = '') => `<div class="box stat ${color}"><b>${value}</b><span>${label}</span></div>`;
const nothing = (title, text, icon = '') => `<div class="nothing">${icon && `<span class="nothing-icon" aria-hidden="true">${icon}</span>`}<h3>${title}</h3><p>${text}</p></div>`;

// Marked questions a student got wrong and hasn't put right yet.
const missed = (a) => !!(a?.tried?.length || a?.missed);
const wrongNow = (step, rec) => (step.questions ?? []).filter((q) => isMarked(q) && missed(rec?.answers?.[q.id]) && !rec.answers[q.id].ok);
// One square of the grid: how a student is doing on one step.
function cellFor(l, rec, i) {
  if (!rec || (!rec.done && i > rec.reached)) return { is: 'unstarted', text: '', says: 'not started' };
  if (rec.done || i < rec.reached) return { is: 'done', text: '✓', says: 'finished' };
  if (wrongNow(l.steps[i], rec).length) return { is: 'stuck', text: '!', says: 'stuck' };
  const n = (l.steps[i].questions ?? []).filter((q) => isAnswered(q, rec.answers[q.id])).length;
  return { is: 'doing', text: n, says: `working, ${many(n, 'question')} answered` };
}
const stuckList = (rows, l) => rows.flatMap(({ p, rec }) => !rec || rec.done ? [] : l.steps.flatMap((s, i) => wrongNow(s, rec).map((q) => ({ p, i, q }))));
// The questions most students got wrong on their first try, once at least 2 students have tried them.
const mostMissed = (rows, l) => l.steps.flatMap((s, i) => (s.questions ?? []).filter(isMarked).map((q) => {
  const tries = rows.map((r) => r.rec?.answers?.[q.id]).filter((a) => a && (a.ok || missed(a))), wrong = tries.filter((a) => !a.first).length;
  return { i, q, reached: tries.length, wrong, rate: wrong / tries.length };
})).filter((x) => x.reached >= 2 && x.wrong).sort((a, b) => b.rate - a.rate || b.reached - a.reached).slice(0, 5);

// ---------- every class ----------
export async function classesPage(box, teacherId, fresh) {
  const [classes, members, students] = await Promise.all([getClasses(teacherId), getMembers(), getStudents()]);
  classes.sort((a, b) => a.period.localeCompare(b.period, undefined, { numeric: true }) || a.name.localeCompare(b.name));
  const real = new Set(students.map((s) => s.uid)), size = (c) => members.filter((m) => m.classId === c.id && real.has(m.uid)).length;
  const placed = new Set(members.filter((m) => classes.some((c) => c.id === m.classId)).map((m) => m.uid)), loose = students.filter((s) => !placed.has(s.uid)).length;
  box.innerHTML = `<header class="dash-head"><div class="eyebrow">Teacher</div><h1>My classes</h1>
      <a class="btn" href="#/teacher/class/all">All students</a><button class="btn yellow" data-new>+ New class</button></header>
    <section class="stats three">${tile(classes.length, classes.length === 1 ? 'Class' : 'Classes', 'violet')}${tile(students.length, students.length === 1 ? 'Student' : 'Students')}${tile(loose, 'Not in a class yet', loose ? 'yellow' : '')}</section>
    ${classes.length ? `<p class="how">Put <b>${location.host}</b> and the class’s join code on the board. New students choose <b>Join a class</b>.</p>
      <section class="classes">${classes.map((c, i) => `<article class="box class-card ${COLORS[i % 3]}${c.id === fresh ? ' fresh' : ''}"><div class="eyebrow">${esc(period(c.period))}</div>
        <h2><a href="#/teacher/class/${c.id}">${esc(c.name)}</a></h2><p>${many(size(c), 'student')}</p>
        <div class="code"><span>Join code</span><b>${c.code}</b></div></article>`).join('')}</section>`
      : `<div class="box">${nothing('No classes yet', 'Make your first class. You’ll get a join code to give your students.', '👥')}</div>`}`;
  box.querySelector('[data-new]').onclick = () => classPopup({}, async (name, per) => {
    const made = await createClass(teacherId, name, per);
    await classesPage(box, teacherId, made.id);
    box.querySelector('.fresh')?.scrollIntoView({ block: 'center' });
  });
}

// ---------- one class's dashboard ----------
export async function classPage(box, units, teacherId, classId, lessonId) {
  const lessons = ready(units), now = lessons.find((x) => x.id === lessonId) ?? lessons[0], { l } = now, every = classId === 'all';
  const [classes, members, everyone] = await Promise.all([every ? [] : getClasses(teacherId), every ? [] : getMembers(classId), getStudents()]);
  const c = classes.find((x) => x.id === classId);
  if (!every && !c) { box.innerHTML = '<p class="lead">That class wasn’t found.</p><p><a href="#/teacher">Back to my classes</a></p>'; return; }
  const students = every ? everyone : everyone.filter((p) => members.some((m) => m.uid === p.uid));
  const rows = await Promise.all(students.map(async (p) => ({ p, rec: (await getWork(p.uid))[now.id] })));
  const done = rows.filter((r) => r.rec?.done).length, stuck = stuckList(rows, l), hard = mostMissed(rows, l);
  const share = (rec) => !rec ? 0 : rec.done ? 1 : rec.reached / l.steps.length, average = rows.length ? rows.reduce((sum, r) => sum + share(r.rec), 0) / rows.length : 0;
  const open = (p, i) => `#/teacher/student/${p.uid}/${now.id}/${classId}${i === undefined ? '' : `/${i + 1}`}`;

  box.innerHTML = `<p class="back"><a href="#/teacher">← My classes</a></p>
    <header class="dash-head"><div class="eyebrow">Teacher${every ? '' : ` · ${esc(period(c.period))}`}</div><h1>${every ? 'All students' : esc(c.name)}</h1>
      <button class="btn" id="refresh">Refresh</button>${every ? '' : '<button class="btn yellow" id="settings">Class settings</button>'}</header>
    ${every ? '' : `<section class="box join-strip"><div class="code large"><span>Join code</span><b>${c.code}</b></div>
      <p>On the board: <b>${location.host}</b><br>Student password: <b>${STUDENT_PASSWORD}</b></p></section>`}
    <section class="stats">${tile(new Set(stuck.map((s) => s.p.uid)).size, 'Students stuck', 'red')}${tile(`${Math.round(average * 100)}%`, `Class average in ${l.title}`, 'yellow')}${tile(done, 'Finished the lesson', 'violet')}${tile(rows.length, rows.length === 1 ? 'Student' : 'Students')}</section>
    ${!rows.length ? `<div class="box">${every ? nothing('No students yet', 'Students show up here when they join one of your classes.', '👥') : nothing('Nobody has joined yet', `Give your students the code <b>${c.code}</b>.`, '👥')}</div>` : `<div class="dash">
      <section class="box grid-box"><div class="grid-head"><h2>Who’s where</h2><div class="tabs">${lessons.map((x, i) => `<a class="c-${x.l.color ?? 'orange'}" href="#/teacher/class/${classId}/${x.id}" ${x === now ? 'aria-current="page"' : ''}>${i + 1}. ${x.l.title}</a>`).join('')}</div></div>
        <div class="grid-scroll c-${l.color ?? 'orange'}"><table class="grid"><thead><tr><th>Student</th>${l.steps.map((s, i) => `<th title="${esc(s.title)}">${i + 1}</th>`).join('')}<th>First try</th><th>Written</th><th>Last on</th>${every ? '' : '<th><span class="sr">Remove</span></th>'}</tr></thead><tbody>
          ${rows.map(({ p, rec }, n) => {
            const t = tally(l, rec);
            return `<tr><td><a class="grid-name" href="${open(p)}">${esc(p.displayName)}<span>${esc(userName(p))}</span></a></td>
              ${l.steps.map((s, i) => { const x = cellFor(l, rec, i), says = esc(`${p.displayName}, step ${i + 1}, ${s.title}: ${x.says}`); return `<td><a class="cell ${x.is}" href="${open(p, i)}" title="${says}" aria-label="${says}">${x.text}</a></td>`; }).join('')}
              <td class="sum">${rec ? `${t.first} / ${t.marked}` : ''}</td><td class="sum">${rec ? `${t.wrote} / ${t.write}` : ''}</td><td class="sum" title="${when(rec?.at)}">${day(rec?.at)}</td>
              ${every ? '' : `<td><button class="linkish" data-remove="${n}" aria-label="Remove ${esc(p.displayName)} from this class">Remove</button></td>`}</tr>`;
          }).join('')}</tbody></table></div>
        <div class="legend"><span><i class="cell done">✓</i> Finished</span><span><i class="cell doing">2</i> Working · questions answered</span><span><i class="cell stuck">!</i> Stuck</span><span><i class="cell unstarted"></i> Not started</span></div></section>
      <div class="side"><section class="box side-box"><h2>🚨 Stuck students</h2>${stuck.length ? `<ul class="stuck-list">${stuck.map(({ p, i, q }) => `<li><span class="cell stuck" title="Step ${i + 1}">${i + 1}</span><div><b>${esc(p.displayName)}</b><p>${l.steps[i].title}: “${q.prompt}”</p></div><a class="btn small" href="${open(p, i)}">Open</a></li>`).join('')}</ul>`
          : nothing('Nobody’s stuck', 'Students show up here when they get a question wrong and haven’t fixed it yet.')}</section>
        <section class="box side-box"><h2>📉 Questions the class keeps missing</h2>${hard.length ? `<ul class="hard-list">${hard.map(({ i, q, reached, wrong, rate }) => `<li><div><span><b>Step ${i + 1}:</b> ${q.prompt}</span><b>${Math.round(rate * 100)}%</b></div>
            <div class="progress"><i style="width:${rate * 100}%"></i></div><p>${wrong} of ${reached} students missed it on their first try</p></li>`).join('')}</ul>`
          : nothing('Nothing yet', 'Once at least 2 students answer the same question, the ones they miss on the first try show up here.')}</section></div></div>`}`;

  const again = () => classPage(box, units, teacherId, classId, now.id);
  box.querySelector('#refresh').onclick = async (e) => {
    const b = e.target;
    b.disabled = true; b.textContent = 'Loading…';
    try { await again(); } catch (err) { console.warn(err); b.disabled = false; b.textContent = 'Couldn’t refresh. Try again'; }
  };
  if (every) return;
  box.querySelector('#settings').onclick = () => {
    const d = classPopup(c, async (name, per) => { await renameClass(c.id, name, per); await again(); });
    d.querySelector('[data-delete]').onclick = () => {
      d.close();
      areYouSure(`Delete ${classLabel(c)}?`, `Its join code will stop working and ${many(rows.length, 'student')} will be taken out of it. Students’ accounts and work are kept. This can’t be undone.`, 'Delete class', async () => { await deleteClass(c); location.hash = '#/teacher'; });
    };
  };
  for (const b of box.querySelectorAll('[data-remove]')) b.onclick = () => {
    const { p } = rows[b.dataset.remove];
    areYouSure(`Remove ${p.displayName}?`, `They’ll be taken out of ${classLabel(c)}. Their work is kept, and they can join again with the code.`, 'Remove', async () => { await removeMember(c.id, p.uid); await again(); });
  };
}

// ---------- everything one student answered in a lesson ----------
export async function studentPage(box, units, uid, lessonId, from = 'all', step) {
  const { l, id } = ready(units).find((x) => x.id === lessonId) ?? ready(units)[0];
  const [p, work] = await Promise.all([getProfile(uid), getWork(uid)]), rec = work[id];
  if (!p) { box.innerHTML = '<p class="lead">That student wasn’t found.</p><p><a href="#/teacher">Back to my classes</a></p>'; return; }
  const t = tally(l, rec);
  box.innerHTML = `<p class="back"><a href="#/teacher/class/${esc(from)}/${id}">← ${from === 'all' ? 'All students' : 'Back to the class'}</a></p>
    <header class="dash-head"><div class="eyebrow">Student · ${esc(userName(p))}</div><h1>${esc(p.displayName)}</h1>${rec ? '<button class="btn" id="reset">Reset this lesson</button>' : ''}</header>
    <section class="stats">${tile(!rec ? 'Not yet' : rec.done ? 'Done' : `${rec.reached + 1} / ${l.steps.length}`, !rec ? `Started ${l.title}` : rec.done ? l.title : `Step they’re on in ${l.title}`, 'violet')}${tile(rec ? `${t.first} / ${t.marked}` : '–', 'Right on the first try', 'yellow')}${tile(rec ? `${t.wrote} / ${t.write}` : '–', 'Written answers')}${tile(rec ? when(rec.at) : '–', 'Last worked', 'long')}</section>
    ${!rec ? '' : l.steps.map((s, i) => !s.questions?.length ? '' : `<section class="box sheet" id="step-${i + 1}"><h2>${i + 1}. ${s.title}</h2>
      ${s.questions.map((q) => `<div class="given"><b>${q.prompt}</b>${answerHTML(q, rec.answers[q.id])}</div>`).join('')}</section>`).join('')}`;
  if (step) box.querySelector(`#step-${Number(step)}`)?.scrollIntoView({ block: 'start' });
  const reset = box.querySelector('#reset');
  if (reset) reset.onclick = () => areYouSure('Reset this lesson?', `All of ${p.displayName}’s answers in ${l.title} will be erased. This can’t be undone.`, 'Erase answers',
    async () => { await deleteWork(uid, id); await studentPage(box, units, uid, lessonId, from); });
}
