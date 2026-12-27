// The teacher's pages: their classes, one class's progress in a lesson, and one student's answers.
import { getEveryone, getWork, getProfile, deleteWork, getClasses, getMembers, createClass, changeClass, deleteClass, removeMember } from './firebase.js';
import { answerHTML, esc, tally } from './questions.js';

const when = (at) => at ? new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
const lastName = (p) => (p.displayName ?? '').trim().split(/\s+/).reverse().join(' ').toLowerCase();
const byName = (a, b) => lastName(a).localeCompare(lastName(b));
const ready = (units) => units.flatMap((u) => u.lessons.filter((l) => !l.soon).map((l) => ({ u, l, id: `${u.id}/${l.id}` })));
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const period = (p) => /^\d/.test(p) ? `Period ${p}` : p;           // "3" reads as "Period 3", but "Period 3" and "Lunch" stay as typed
export const classLabel = (c) => `${c.name}, ${period(c.period)}`;
const getStudents = async () => (await getEveryone()).filter((p) => p.role === 'student').sort(byName);

// The boxes for making a class or changing one. save(name, period, password) does the work.
const classForm = (button, c = {}) => `<form class="class-form"><label>Class name <input name="title" maxlength="60" value="${esc(c.name)}" placeholder="Physics" autocomplete="off" required></label>
  <label class="short">Period <input name="period" maxlength="20" value="${esc(c.period)}" placeholder="3" autocomplete="off" required></label>
  <label>Student password <input name="pass" maxlength="60" value="${esc(c.password)}" autocomplete="off" spellcheck="false" required></label>
  <button class="btn primary">${button}</button>
  <p class="about">Every student who joins gets this password. ${c.id ? 'Changing it doesn’t change accounts students already have.' : ''}</p><p class="note hint" role="alert" hidden></p></form>`;
function onSave(form, save) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = form.title.value.trim(), per = form.period.value.trim(), pass = form.pass.value.trim(), oops = form.querySelector('[role=alert]'), go = form.querySelector('button');
    const fail = (text) => { oops.textContent = text; oops.hidden = false; go.disabled = false; };
    if (!name || !per) return fail('Give the class a name and a period.');
    if (pass.length < 6) return fail('The student password needs at least 6 characters.');
    go.disabled = true; oops.hidden = true;
    try { await save(name, per, pass); } catch (err) { console.warn(err); fail('That didn’t save. Check your internet and try again.'); }
  };
}

// ---------- every class ----------
export async function classesPage(box, teacherId, fresh) {
  const [classes, members, students] = await Promise.all([getClasses(teacherId), getMembers(), getStudents()]);
  classes.sort((a, b) => a.period.localeCompare(b.period, undefined, { numeric: true }) || a.name.localeCompare(b.name));
  const real = new Set(students.map((s) => s.uid)), size = (c) => members.filter((m) => m.classId === c.id && real.has(m.uid)).length;
  const placed = new Set(members.filter((m) => classes.some((c) => c.id === m.classId)).map((m) => m.uid)), loose = students.filter((s) => !placed.has(s.uid)).length;
  box.innerHTML = `<h1 class="big">My classes</h1>
    ${classes.length ? `<p class="lead">Put <b>${location.host}</b> and the class’s join code on the board. New students choose <b>Join a class</b>.</p>
      <section class="classes">${classes.map((c) => `<div class="class-card${c.id === fresh ? ' fresh' : ''}"><div><h2><a href="#/teacher/class/${c.id}">${esc(c.name)}</a></h2><p>${esc(period(c.period))}, ${many(size(c), 'student')}</p></div>
        <div class="code"><span>Join code</span><b>${c.code}</b></div></div>`).join('')}</section>`
      : '<p class="lead">Make your first class. You’ll get a join code to give your students.</p>'}
    <section class="sheet"><h2>New class</h2>${classForm('Create class', { password: classes.find((c) => c.password)?.password })}</section>
    <p><a href="#/teacher/class/all">All students</a> (${students.length}${loose ? `, ${loose} not in a class yet` : ''})</p>`;
  onSave(box.querySelector('form'), async (name, per, pass) => {
    const made = await createClass(teacherId, name, per, pass);
    await classesPage(box, teacherId, made.id);
    box.querySelector('.fresh')?.scrollIntoView({ block: 'center' });
  });
}

// ---------- one class ----------
export async function classPage(box, units, teacherId, classId, lessonId) {
  const lessons = ready(units), now = lessons.find((x) => x.id === lessonId) ?? lessons[0], { l } = now, every = classId === 'all';
  const [classes, members, everyone] = await Promise.all([every ? [] : getClasses(teacherId), every ? [] : getMembers(classId), getStudents()]);
  const c = classes.find((x) => x.id === classId);
  if (!every && !c) { box.innerHTML = '<p class="lead">That class wasn’t found.</p><p><a href="#/teacher">Back to my classes</a></p>'; return; }
  const students = every ? everyone : everyone.filter((p) => members.some((m) => m.uid === p.uid));
  const rows = await Promise.all(students.map(async (p) => ({ p, rec: (await getWork(p.uid))[now.id] })));
  const done = rows.filter((r) => r.rec?.done).length, going = rows.filter((r) => r.rec && !r.rec.done).length;
  box.innerHTML = `<p><a href="#/teacher">Back to my classes</a></p>
    <div class="class-head"><div><h1 class="big">${every ? 'All students' : esc(c.name)}</h1>${every ? '' : `<p class="lead">${esc(period(c.period))}, ${many(rows.length, 'student')}<br>Student password: ${c.password ? `<b>${esc(c.password)}</b>` : 'not set yet. Add it in Class settings, or nobody new can join.'}</p>`}</div>
      ${every ? '' : `<div class="code large"><span>Join code</span><b>${c.code}</b></div>`}</div>
    <div class="class-bar"><label>Lesson <select id="pick">${lessons.map((x) => `<option value="${x.id}" ${x === now ? 'selected' : ''}>${x.u.title}: ${x.l.title}</option>`).join('')}</select></label>
      <span>${done} finished, ${going} working on it, ${rows.length - done - going} not started</span><button class="btn small" id="refresh">Refresh</button></div>
    ${rows.length ? `<div class="table"><table><thead><tr><th>Student</th><th>Progress</th><th>Right on first try</th><th>Written answers</th><th>Last worked</th>${every ? '' : '<th><span class="sr">Remove</span></th>'}</tr></thead><tbody>
      ${rows.map(({ p, rec }, i) => {
        const t = tally(l, rec);
        return `<tr><td><a href="#/teacher/student/${p.uid}/${now.id}/${classId}">${esc(p.displayName)}</a></td>
          <td>${!rec ? '<span class="dim">Not started</span>' : rec.done ? '<em class="pill good">✓ Done</em>' : `On step ${rec.reached + 1} of ${l.steps.length}`}</td>
          <td>${rec ? `${t.first} of ${t.marked}` : ''}</td><td>${rec ? `${t.wrote} of ${t.write}` : ''}</td><td>${when(rec?.at)}</td>
          ${every ? '' : `<td><button class="linkish" data-remove="${i}" aria-label="Remove ${esc(p.displayName)} from this class">Remove</button></td>`}</tr>`;
      }).join('')}</tbody></table></div>` : `<p class="lead">${every ? 'No student accounts yet.' : `Nobody has joined yet. Give your students the code <b>${c.code}</b>.`}</p>`}
    ${every ? '' : `<details class="settings"><summary>Class settings</summary>${classForm('Save changes', c)}<button class="linkish danger" id="delete">Delete this class</button></details>`}`;
  const again = () => classPage(box, units, teacherId, classId, now.id);
  // for the buttons that change something: say so if it didn't work
  const attempt = async (work) => { try { await work(); } catch (err) { console.warn(err); alert('That didn’t work. Check your internet and try again.'); } };
  box.querySelector('#pick').onchange = (e) => { location.hash = `#/teacher/class/${classId}/${e.target.value}`; };
  box.querySelector('#refresh').onclick = async (e) => { e.target.disabled = true; e.target.textContent = 'Loading…'; await attempt(again); e.target.disabled = false; e.target.textContent = 'Refresh'; };
  if (every) return;
  onSave(box.querySelector('.class-form'), async (name, per, pass) => { await changeClass(c, name, per, pass); await again(); });
  for (const b of box.querySelectorAll('[data-remove]')) b.onclick = () => {
    const { p } = rows[b.dataset.remove];
    if (confirm(`Take ${p.displayName} out of ${classLabel(c)}? Their work is kept, and they can join again with the code.`)) attempt(async () => { await removeMember(c.id, p.uid); await again(); });
  };
  box.querySelector('#delete').onclick = () => {
    if (confirm(`Delete ${classLabel(c)}? Its join code will stop working and ${many(rows.length, 'student')} will be taken out of it. Students’ accounts and work are kept. This can’t be undone.`)) attempt(async () => { await deleteClass(c); location.hash = '#/teacher'; });
  };
}

// ---------- everything one student answered in a lesson ----------
export async function studentPage(box, units, uid, lessonId, from = 'all') {
  const { l, id } = ready(units).find((x) => x.id === lessonId) ?? ready(units)[0];
  const [p, work] = await Promise.all([getProfile(uid), getWork(uid)]), rec = work[id];
  if (!p) { box.innerHTML = '<p class="lead">That student wasn’t found.</p><p><a href="#/teacher">Back to my classes</a></p>'; return; }
  const t = tally(l, rec);
  box.innerHTML = `<p><a href="#/teacher/class/${esc(from)}/${id}">${from === 'all' ? 'Back to all students' : 'Back to the class'}</a></p><h1 class="big">${esc(p.displayName)}</h1>
    <p class="lead"><b>${l.title}</b><br>${!rec ? 'Not started yet.' : `${rec.done ? 'Finished' : `On step ${rec.reached + 1} of ${l.steps.length}`}. ${t.first} of ${t.marked} right on the first try. Last worked ${when(rec.at)}.`}</p>
    ${!rec ? '' : l.steps.filter((s) => s.questions?.length).map((s) => `<section class="sheet"><h2>${l.steps.indexOf(s) + 1}. ${s.title}</h2>
      ${s.questions.map((q) => `<div class="given"><b>${q.prompt}</b>${answerHTML(q, rec.answers[q.id])}</div>`).join('')}</section>`).join('')}
    ${rec ? '<button class="linkish" id="reset">Reset this lesson for this student</button>' : ''}`;
  const reset = box.querySelector('#reset');
  if (reset) reset.onclick = async () => {
    if (!confirm(`Erase all of ${p.displayName}’s answers for this lesson? This can’t be undone.`)) return;
    try { await deleteWork(uid, id); await studentPage(box, units, uid, lessonId, from); }
    catch (err) { console.warn(err); alert('That didn’t work. Check your internet and try again.'); }
  };
}
