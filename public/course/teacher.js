// The teacher's pages: the class list for a lesson, and one student's answers.
import { getEveryone, getWork, getProfile, deleteWork } from './firebase.js';
import { answerHTML, esc, tally } from './questions.js';

const when = (at) => at ? new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
const lastName = (p) => (p.displayName ?? '').trim().split(/\s+/).reverse().join(' ').toLowerCase();
const ready = (units) => units.flatMap((u) => u.lessons.filter((l) => !l.soon).map((l) => ({ u, l, id: `${u.id}/${l.id}` })));

// Every student, with how far they are in one lesson
export async function classPage(box, units, lessonId) {
  const lessons = ready(units), now = lessons.find((x) => x.id === lessonId) ?? lessons[0], { l } = now;
  const students = (await getEveryone()).filter((p) => p.role === 'student').sort((a, b) => lastName(a).localeCompare(lastName(b)));
  const rows = await Promise.all(students.map(async (p) => ({ p, rec: (await getWork(p.uid))[now.id] })));
  const done = rows.filter((r) => r.rec?.done).length, going = rows.filter((r) => r.rec && !r.rec.done).length;
  box.innerHTML = `<h1 class="big">My class</h1>
    <div class="class-bar"><label>Lesson <select id="pick">${lessons.map((x) => `<option value="${x.id}" ${x === now ? 'selected' : ''}>${x.u.title}: ${x.l.title}</option>`).join('')}</select></label>
      <span>${done} finished, ${going} working on it, ${rows.length - done - going} not started</span><button class="btn small" id="refresh">Refresh</button></div>
    ${rows.length ? `<div class="table"><table><thead><tr><th>Student</th><th>Progress</th><th>Right on first try</th><th>Written answers</th><th>Last worked</th></tr></thead><tbody>
      ${rows.map(({ p, rec }) => {
        const t = tally(l, rec);
        return `<tr><td><a href="#/teacher/${p.uid}/${now.id}">${esc(p.displayName)}</a></td>
          <td>${!rec ? '<span class="dim">Not started</span>' : rec.done ? '<em class="pill good">✓ Done</em>' : `On step ${rec.reached + 1} of ${l.steps.length}`}</td>
          <td>${rec ? `${t.first} of ${t.marked}` : ''}</td><td>${rec ? `${t.wrote} of ${t.write}` : ''}</td><td>${when(rec?.at)}</td></tr>`;
      }).join('')}</tbody></table></div>` : '<p class="lead">No student accounts yet.</p>'}`;
  box.querySelector('#pick').onchange = (e) => { location.hash = `#/teacher/class/${e.target.value}`; };
  box.querySelector('#refresh').onclick = async (e) => { e.target.disabled = true; e.target.textContent = 'Loading…'; await classPage(box, units, now.id); };
}

// Everything one student answered in a lesson
export async function studentPage(box, units, uid, lessonId) {
  const { l, id } = ready(units).find((x) => x.id === lessonId) ?? ready(units)[0];
  const [p, work] = await Promise.all([getProfile(uid), getWork(uid)]), rec = work[id];
  if (!p) { box.innerHTML = '<p class="lead">That student wasn’t found.</p><p><a href="#/teacher">Back to my class</a></p>'; return; }
  const t = tally(l, rec);
  box.innerHTML = `<p><a href="#/teacher/class/${id}">Back to my class</a></p><h1 class="big">${esc(p.displayName)}</h1>
    <p class="lead"><b>${l.title}</b><br>${!rec ? 'Not started yet.' : `${rec.done ? 'Finished' : `On step ${rec.reached + 1} of ${l.steps.length}`}. ${t.first} of ${t.marked} right on the first try. Last worked ${when(rec.at)}.`}</p>
    ${!rec ? '' : l.steps.filter((s) => s.questions?.length).map((s) => `<section class="sheet"><h2>${l.steps.indexOf(s) + 1}. ${s.title}</h2>
      ${s.questions.map((q) => `<div class="given"><b>${q.prompt}</b>${answerHTML(q, rec.answers[q.id])}</div>`).join('')}</section>`).join('')}
    ${rec ? '<button class="linkish" id="reset">Reset this lesson for this student</button>' : ''}`;
  const reset = box.querySelector('#reset');
  if (reset) reset.onclick = async () => {
    if (!confirm(`Erase all of ${p.displayName}’s answers for this lesson? This can’t be undone.`)) return;
    await deleteWork(uid, id);
    studentPage(box, units, uid, lessonId);
  };
}
