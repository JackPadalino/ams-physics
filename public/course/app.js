// The course: home, unit and lesson pages, picked by the address after #.
//   #/                     every unit
//   #/sound                a unit and its lessons
//   #/sound/what-is-sound  a lesson: words on the left, the scene on the right
//   #/teacher              the teacher's classes, then one class, then one student's answers
// Everyone signs in first. For teachers, every step is open and pasting works.
import { units } from './content/sound.js';
import { record, save as saveWork, started, isDone, startOver, loadFor, flush, watchStatus } from './progress.js';
import { watchUser, signIn, createAccount, isSchoolEmail, cleanCode, leaveAccount, getProfile, getMyClasses, joinClass, getEdits, CODE_LENGTH } from './firebase.js';
import { withEdits, fit } from './versions.js';
import { editPage, pickClass } from './editor.js';
import { classesPage, classPage, studentPage, classLabel } from './teacher.js';
import { mountTube } from './tube.js';
import { questionHTML, isAnswered, listen, tally, esc } from './questions.js';
import { allowPasting } from './clipboard.js';

const app = document.getElementById('app');
let myClasses = [];         // the classes a student has joined, the newest first
let registering = false;    // while a new account is being made
let me = null;              // who is signed in: { uid, displayName, role }
const isTeacher = () => me?.role === 'teacher';
const lessonId = (u, l) => `${u.id}/${l.id}`;
let leave = () => {};       // tidies up the page we're leaving

const initials = (name) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
function topbar(crumbs) {
  return `<header class="topbar"><a class="brand" href="#/"><span class="logo">~</span> AMS Physics</a>
    <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c, i) => `<span${i === crumbs.length - 1 ? ' class="here"' : ''}>${c.to ? `<a href="${c.to}">${c.t}</a>` : c.t}</span>`).join('')}</nav>
    <div class="who"><span class="status" role="status"></span>${isTeacher() ? '<a class="to-lessons" href="#/">Lessons</a><a href="#/teacher">My classes</a>' : ''}${isTeacher() ? `<em class="pill teacher">Teacher</em><span class="avatar" aria-hidden="true">${esc(initials(me.displayName))}</span>` : ''}<span class="name">${esc(me.displayName)}</span><button data-out>Sign out</button></div></header>`;
}
const bar = (n, max, label) => `<div class="progress" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}"><i style="width:${max ? n / max * 100 : 0}%"></i></div>`;

// ---------- home ----------
function homePage() {
  document.title = 'AMS Physics';
  app.innerHTML = topbar([]) + `<main class="page">
    <h1 class="big">Physics you can see</h1>
    <p class="lead">Try something, watch what happens, and work out why.</p>
    ${isTeacher() ? '' : joinHTML()}
    <section class="cards">${units.map((u) => {
      const done = u.lessons.filter((l) => isDone(lessonId(u, l))).length;
      return `<a class="card c-orange" href="#/${u.id}"><span class="icon">${u.icon}</span>
        <span class="grow"><b class="title">Unit ${u.order}: ${u.title}</b><span class="desc">${u.description}</span>
        <span class="meta">${bar(done, u.lessons.length, `${u.title} progress`)} ${done} of ${u.lessons.length} lessons done</span></span>
        <span class="btn primary">Open</span></a>`;
    }).join('')}</section>
    ${exploreCard()}</main>`;
  const form = app.querySelector('#join');
  if (form) form.onsubmit = join;
}
// a student's classes, and the box for a join code
function joinHTML(problem = '', typed = '') {
  const form = `<form id="join"><label>Class code <input name="code" value="${esc(typed)}" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
    <button class="btn ${myClasses.length ? '' : 'primary'}">Join</button><p class="note hint" role="alert" ${problem ? '' : 'hidden'}>${problem}</p></form>`;
  return myClasses.length ? `<section class="join in"><p>${myClasses.length > 1 ? 'Your classes' : 'Your class'}: <b>${myClasses.map((c) => esc(classLabel(c))).join(', ')}</b></p>
      <details ${problem ? 'open' : ''}><summary>Join another class</summary>${form}</details></section>`
    : `<section class="join"><h2>Join your class</h2><p>Type the ${CODE_LENGTH}-character code your teacher gave you.</p>${form}</section>`;
}
async function join(e) {
  e.preventDefault();
  const form = e.target, typed = form.code.value, code = cleanCode(typed), go = form.querySelector('button');
  const again = (problem) => {
    if (!form.isConnected) return;
    app.querySelector('.join').outerHTML = joinHTML(problem, problem ? typed : '');
    app.querySelector('#join').onsubmit = join;
    if (problem) app.querySelector('#join input').focus();
  };
  if (code.length !== CODE_LENGTH) return again(`Codes have ${CODE_LENGTH} letters and numbers. Check yours and try again.`);
  if (myClasses.some((c) => c.code === code)) return again('You’re already in that class.');
  go.disabled = true; go.textContent = 'Joining…';
  try {
    if (!await joinClass(me.uid, code)) return again('No class has that code. Check it with your teacher.');
    myClasses = await getMyClasses(me.uid);
    again('');
  } catch (err) { console.warn(err); again('Couldn’t join just now. Check your internet and try again.'); }
}
const exploreCard = () => `<a class="card plain" href="explore.html"><span class="icon">🔭</span>
  <span class="grow"><b class="title">Free explore</b><span class="desc">The full sound wave simulator, with the clapper, the speaker and the Doppler street. Nothing is checked here.</span></span>
  <span class="btn">Open</span></a>`;

// ---------- unit ----------
function unitPage(u) {
  document.title = `${u.title} · AMS Physics`;
  const done = u.lessons.filter((l) => isDone(lessonId(u, l))).length;
  const next = u.lessons.find((l) => !l.soon && !isDone(lessonId(u, l)));
  app.innerHTML = topbar([{ t: u.title }]) + `<main class="page">
    <section class="hero"><div><h1 class="big">Unit ${u.order}: ${u.title}</h1><p class="lead">${u.description}</p></div>
      <div class="hero-side"><div class="row"><span>Unit progress</span><b>${done} of ${u.lessons.length} lessons</b></div>${bar(done, u.lessons.length, 'Unit progress')}
      ${next ? `<a class="btn primary wide" href="#/${lessonId(u, next)}">${started(lessonId(u, next)) ? 'Continue' : 'Start'}: ${next.title}</a>` : '<p class="allset">You’ve finished every lesson that’s ready.</p>'}</div></section>
    <section class="cards">${u.lessons.map((l, i) => {
      const id = lessonId(u, l), fin = isDone(id), r = started(id) || fin ? record(id) : null;
      const count = l.soon ? 0 : r?.order?.length ?? l.steps.length;       // their class may have more or fewer
      const inner = `<span class="icon">${l.icon}</span><span class="grow"><b class="title">Lesson ${i + 1}: ${l.title}
          ${fin ? '<em class="pill good">✓ Done</em>' : r ? '<em class="pill">In progress</em>' : ''}</b>
        <span class="desc">${l.description}</span>
        ${l.soon ? '' : `<span class="meta">${bar(fin ? count : r ? r.reached : 0, count, `${l.title} progress`)} ${count} steps, about ${l.minutes} minutes</span>`}</span>`;
      if (l.soon && isTeacher()) return `<a class="card c-${l.color} soon" href="#/${id}">${inner}<span class="btn">Look inside</span></a>`;
      return l.soon ? `<div class="card c-${l.color} soon">${inner}<span class="btn off">Coming soon</span></div>`
        : `<a class="card c-${l.color}${l === next ? ' current' : ''}" href="#/${id}">${inner}<span class="btn ${l === next ? 'primary' : ''}">${fin ? 'Review' : r ? 'Continue' : 'Start'}</span></a>`;
    }).join('')}</section>
    ${exploreCard()}</main>`;
}

// a lesson that isn't built yet: only teachers can open it
function soonPage(u, l) {
  document.title = `${l.title} · AMS Physics`;
  app.innerHTML = topbar([{ t: u.title, to: `#/${u.id}` }, { t: l.title }]) + `<main class="page"><h1 class="big">${l.title}</h1><p class="lead">${l.description}</p>
    <p>This lesson hasn’t been built yet, so there are no steps or questions to open. Students see it as “Coming soon”. You can already show its ideas with the simulator.</p>
    <p><a class="btn primary" href="explore.html">Open the simulator</a> <a class="btn" href="#/${u.id}">Back to the unit</a></p></main>`;
}

// ---------- lesson ----------
// Opens a lesson with the questions its class uses. Students get their own class's; a teacher can look at any class's.
async function openLesson(u, l, asked) {
  const here = location.hash, still = () => me && location.hash === here;
  app.innerHTML = topbar([{ t: u.title, to: `#/${u.id}` }]) + '<main class="page"><p class="lead">Loading…</p></main>';
  const load = async () => { const c = isTeacher() ? asked : myClasses[0]?.id; return c ? (await getEdits(c))[lessonId(u, l)] : undefined; };
  let steps;
  try {
    steps = await load().catch(async (err) => {
      if (isTeacher() || err.code !== 'permission-denied') throw err;
      myClasses = await getMyClasses(me.uid);     // they were taken out of that class
      return load();
    });
  } catch (err) {
    console.warn(err);
    if (!still()) return;
    app.querySelector('main').innerHTML = '<p class="lead">Couldn’t load this lesson. Check your internet, then try again.</p><button class="btn primary">Try again</button>';
    app.querySelector('main button').onclick = show;
    return;
  }
  if (still()) lessonPage(u, withEdits(l, steps), isTeacher() ? asked : null);
}
function lessonPage(u, l, classId) {
  const id = lessonId(u, l), rec = Object.assign(record(id), fit(l, record(id)), { order: l.steps.map((s) => s.id) }), save = () => saveWork(id), number = u.lessons.findIndex((x) => x.id === l.id) + 1;
  document.title = `${l.title} · AMS Physics`;
  if (isTeacher()) rec.reached = Math.max(rec.reached, l.steps.length - 1);
  app.innerHTML = `<div class="lesson c-${l.color}">${topbar([{ t: u.title, to: `#/${u.id}` }, { t: `Lesson ${number}` }])}
    <div class="split">
      <section class="panel"><div class="panel-head"><div class="lesson-name">Lesson ${number}: ${l.title}${isTeacher() ? ' <button class="btn small" id="edit">Edit lesson</button>' : ''}</div><nav class="steps" aria-label="Steps"></nav><h1 tabindex="-1"></h1></div>
        <div class="panel-body"></div><div class="panel-foot"></div></section>
      <section class="stage" aria-label="Simulation">
        <div class="screen"><iframe title="Sound wave simulation" src="explore.html?embed=1" allow="autoplay"></iframe><div class="tube-box" hidden></div><div class="loading">Loading the air…</div></div>
        <div class="controls"></div>
      </section>
    </div></div>`;
  const $ = (q) => app.querySelector(q);
  const frame = $('iframe'), tubeBox = $('.tube-box'), body = $('.panel-body'), foot = $('.panel-foot'), controls = $('.controls');
  let sim = null, tube = null, ended = false;
  if (isTeacher()) $('#edit').onclick = () => { if (classId) location.hash = `#/teacher/class/${classId}/${id}/edit`; else pickClass(me.uid, id); };
  let live = {};                                // what the control buttons show: { frozen, tone, particles, bubble, speed }
  const step = () => l.steps[rec.step];

  // --- progress through a step ---
  const taskKey = (s, t) => `${s.id}/${t.id}`;
  const taskDone = (s, t) => !!rec.tasks[taskKey(s, t)];
  const answered = (q) => isAnswered(q, rec.answers[q.id]);
  const stepDone = (s) => (s.tasks ?? []).every((t) => taskDone(s, t)) && (s.questions ?? []).every(answered);
  function happened(name, detail) {             // something happened in the scene: does it tick off a task?
    const s = step();
    for (const t of s.tasks ?? []) {
      if (taskDone(s, t) || t.on !== name || (t.is !== undefined && t.is !== detail)) continue;
      if (t.needs && !rec.tasks[`${s.id}/${t.needs}`]) continue;
      rec.tasks[taskKey(s, t)] = true;
      save(); drawFoot();
      $('.todo').outerHTML = todoHTML(s);         // just the list, so nothing the student is typing or dragging is disturbed
      return;                                   // one thing done, one tick
    }
  }

  // --- the words ---
  const todoHTML = (s) => `<div class="todo"><h2>Try it</h2><ol>${s.tasks.map((t) => {
    const ok = taskDone(s, t);
    return `<li class="${ok ? 'ok' : ''}"><span class="tick" aria-hidden="true">${ok ? '✓' : ''}</span><span>${t.text}${ok ? '<span class="sr"> (done)</span>' : ''}</span></li>`;
  }).join('')}</ol></div>`;
  function recallHTML(s) {                      // look back at the guess, once this step's question is answered
    if (!s.recall || !s.questions.every(answered)) return '';
    const q = l.steps.find((x) => x.id === s.recall.step)?.questions.find((x) => x.id === s.recall.question), pick = rec.answers[s.recall.question]?.pick;
    if (!q || pick === undefined) return '';       // the teacher may have taken that question out
    return `<div class="recall"><b>Your first guess</b><p>“${q.choices[pick].text}”</p><p>${pick === s.recall.right ? s.recall.yes : s.recall.no}</p></div>`;
  }
  function drawBody() {
    const s = step(), key = document.activeElement?.dataset?.key;
    body.innerHTML = `<div class="words-body">${s.body}</div>
      ${s.tasks ? todoHTML(s) : ''}
      ${(s.questions ?? []).map((q, i) => questionHTML(q, rec.answers[q.id], s.quiz ? i + 1 : 0)).join('')}
      ${recallHTML(s)}${s.after && (s.questions ?? []).every(answered) ? s.after : ''}`;
    if (key) body.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }
  function drawFoot() {
    const s = step(), ok = isTeacher() || stepDone(s), last = rec.step === l.steps.length - 1;
    const left = (s.tasks ?? []).some((t) => !taskDone(s, t)) ? 'Finish the steps under Try it first.'
      : !(s.questions ?? []).every(answered) ? (s.quiz ? 'Answer every question to finish.' : 'Answer the questions to go on.') : '';
    foot.innerHTML = `<button class="btn" id="back" ${rec.step ? '' : 'disabled'}>Back</button><span class="left">${ok ? '' : left}</span>
      <button class="btn primary" id="next" ${ok ? '' : 'disabled'}>${last ? 'Finish lesson' : 'Next'}</button>`;
    $('#back').onclick = () => go(rec.step - 1);
    $('#next').onclick = () => { if (last) finish(); else { rec.reached = Math.max(rec.reached, rec.step + 1); go(rec.step + 1); } };
  }
  function drawHead() {
    $('.panel-head h1').textContent = step().title;
    $('.steps').innerHTML = l.steps.map((s, i) => `<button class="${i === rec.step ? 'now' : i < rec.reached || rec.done ? 'ok' : ''}" data-step="${i}" ${i > rec.reached && !rec.done ? 'disabled' : ''}
      aria-label="Step ${i + 1}: ${esc(s.title)}" title="${esc(s.title)}" ${i === rec.step ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('');
  }
  listen(body, {
    find: (qid) => ({ q: step().questions.find((q) => q.id === qid), a: (rec.answers[qid] ??= {}) }),
    redraw() { save(); drawBody(); drawFoot(); },
    typed() { save(); drawFoot(); },
  });
  $('.steps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) go(+b.dataset.step); });

  // --- the scene and its buttons ---
  const CONTROL = {
    clap: () => '<button class="btn act" data-do="clap">👏 Clap</button>',
    tone: () => `<button class="btn act" data-do="tone">${live.tone ? 'Stop tone' : '🔊 Play tone'}</button>`,
    freeze: () => `<button class="btn" data-do="freeze" aria-pressed="${live.frozen}">${live.frozen ? 'Unfreeze' : 'Freeze'}</button>`,
    particles: () => `<button class="btn" data-do="particles" aria-pressed="${live.particles}">Air particles: ${live.particles ? 'on' : 'off'}</button>`,
    speed: () => `<label class="speed">Slower <input type="range" data-do="speed" min="0.2" max="1" step="0.05" value="${live.speed}" aria-label="Wave speed"> Faster</label>`,
  };
  const drawControls = () => { controls.innerHTML = (step().controls ?? []).map((c) => CONTROL[c]()).join(''); };
  function freeze(on) { live.frozen = on; if (tube) tube.freeze(on); else sim?.set({ paused: on }); }
  controls.addEventListener('click', (e) => {
    const what = e.target.closest('button')?.dataset.do;
    if (!what || (!sim && !tube)) return;
    if (what === 'clap') { live.frozen = false; sim.clap(); }
    if (what === 'tone') { live.tone = !live.tone; live.frozen = false; sim.tone(live.tone); happened('tone', live.tone); }
    if (what === 'freeze') { freeze(!live.frozen); if (live.frozen) happened('freeze'); }
    if (what === 'particles') { live.particles = !live.particles; sim.set({ particles: live.particles }); happened('particles', live.particles); }
    drawControls();
    controls.querySelector(`[data-do=${what}]`)?.focus();
  });
  controls.addEventListener('input', (e) => { if (e.target.dataset.do === 'speed') { live.speed = +e.target.value; sim?.set({ speed: live.speed }); } });
  function setScene() {
    const s = step(), view = s.view ?? 'sim', sc = s.scene ?? {};
    tube?.destroy(); tube = null;
    live = { frozen: false, tone: false, particles: !!sc.particles, speed: sc.speed ?? 0.6 };
    $('.split').classList.toggle('solo', view === 'none');
    tubeBox.hidden = view !== 'tube';
    if (view === 'tube') tube = mountTube(tubeBox, (name, d) => happened(name, d));
    if (sim) {
      sim.sleep(view !== 'sim');
      sim.set(view === 'sim' ? { clear: true, probe: false, speed: 0.6, ...sc } : { clear: true });
      $('.loading').hidden = true;
    }
    drawControls();
  }
  const connect = () => {
    if (ended || sim) return;
    sim = frame.contentWindow?.sim ?? null;
    if (!sim) return;
    sim.onEvent = (name, detail) => happened(name, detail);
    setScene();
  };
  frame.addEventListener('load', connect);

  function go(i) {
    rec.step = i;
    save(); drawHead(); drawBody(); drawFoot(); setScene();
    body.scrollTop = 0;
    $('.panel-head h1').focus({ preventScroll: true });
  }
  function finish() {
    rec.done = true; rec.reached = l.steps.length - 1;
    save();
    const score = tally(l, rec), wrote = l.steps.flatMap((s) => s.questions ?? []).filter((q) => q.type === 'write' && rec.answers[q.id]?.text?.trim());
    $('.panel-head h1').textContent = 'Lesson complete';
    drawHeadDone();
    body.innerHTML = `<div class="finish"><p class="score">You got <b>${score.first} of ${score.marked}</b> right on your first try.</p>
      <h2>Now you can…</h2><ul>${l.goals.map((g) => `<li>${g}</li>`).join('')}</ul>
      ${wrote.length ? `<h2>What you wrote</h2>${wrote.map((q) => `<div class="wrote"><b>${q.prompt}</b><blockquote>${esc(rec.answers[q.id].text)}</blockquote></div>`).join('')}` : ''}
      ${isTeacher() ? '<button class="linkish" id="again">Start this lesson over</button>' : ''}</div>`;
    if (isTeacher()) $('#again').onclick = async () => { if (confirm('Start over? This erases your answers for this lesson.')) { await startOver(id); show(); } };
    foot.innerHTML = `<button class="btn" id="back">Look back</button><span class="left"></span><a class="btn primary" href="#/${u.id}">Back to the unit</a>`;
    $('#back').onclick = () => go(l.steps.length - 1);
    body.scrollTop = 0;
    $('.panel-head h1').focus({ preventScroll: true });
  }
  function drawHeadDone() { const t = $('.panel-head h1').textContent; drawHead(); $('.panel-head h1').textContent = t; }

  leave = () => { ended = true; tube?.destroy(); sim?.set({ clear: true }); };
  go(Math.min(rec.step, l.steps.length - 1));
  connect();
}

// ---------- sign in ----------
// Signing in, or (making) a student creating their account with the code on the board
function loginPage({ notSetUp, making } = {}) {
  document.title = `${making ? 'Join a class' : 'Sign in'} · AMS Physics`;
  app.innerHTML = `<main class="login"><form class="login-card" novalidate><span class="logo">~</span><h1>${making ? 'Join your class' : 'AMS Physics'}</h1>
    ${notSetUp ? '<p>This account isn’t finished yet. Sign out, choose Join a class, and fill it in again.</p><button class="btn" type="button" data-out>Sign out</button>'
      : making ? `<p>Your teacher will give you the join code.</p>
      <label>Join code<input name="code" class="codebox" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <div class="pair"><label>First name<input name="first" maxlength="29" autocomplete="given-name"></label>
        <label>Last name<input name="last" maxlength="29" autocomplete="family-name"></label></div>
      <label>School email<input name="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false"></label>`
      : `<p>Sign in with your school email and the password from your teacher.</p>
      <label>School email<input name="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
      <label>Password<input name="password" type="password" autocomplete="current-password"></label>`}
    ${notSetUp ? '' : `<p class="note hint" role="alert" hidden></p><button class="btn primary">${making ? 'Join' : 'Sign in'}</button>
      <p class="swap">${making ? 'Already joined?' : 'New here?'} <button type="button" class="linkish" id="swap">${making ? 'Sign in' : 'Join a class'}</button></p>`}</form></main>`;
  if (notSetUp) return;
  const form = app.querySelector('form'), oops = form.querySelector('[role=alert]'), go = form.querySelector('.primary'), label = go.textContent;
  const fail = (text, box) => { oops.textContent = text; oops.hidden = false; go.disabled = false; go.textContent = label; box?.focus(); };
  const busy = (text) => { go.disabled = true; go.textContent = text; oops.hidden = true; };
  form.querySelector('#swap').onclick = () => { loginPage({ making: !making }); app.querySelector('input').focus(); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const empty = [...form.querySelectorAll('input')].find((x) => !x.value.trim());
    if (empty) return fail('Fill in every box first.', empty);
    if (making) return register(form, fail, busy);
    busy('Signing in…');
    try { await signIn(form.email.value, form.password.value); } catch (err) {
      fail(accountProblem(err) ?? 'That email and password don’t match. Check them and try again.');
    }
  };
}
const accountProblem = (err) => ({
  'auth/network-request-failed': 'Can’t reach the internet. Check your connection and try again.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
})[err.code];
async function register(form, fail, busy) {
  const code = cleanCode(form.code.value), tidy = (box) => box.value.trim().replace(/\s+/g, ' ');
  if (code.length !== CODE_LENGTH) return fail(`Join codes have ${CODE_LENGTH} letters and numbers. Check yours and try again.`, form.code);
  if (!isSchoolEmail(form.email.value)) return fail('Use your school email. It ends in @amsbronx.org.', form.email);
  busy('Joining…');
  registering = true;       // Firebase signs them in partway through: wait until the whole account is ready
  try {
    const user = await createAccount({ displayName: `${tidy(form.first)} ${tidy(form.last)}`, schoolEmail: form.email.value, code });
    location.hash = '#/';
    await enter(user);
  } catch (err) {
    console.warn(err);
    if (err.code === 'no-class') fail('No class has that code. Check it with your teacher.', form.code);
    else if (err.code === 'auth/email-already-in-use') fail('That email has already joined. Sign in instead, or tell your teacher if it wasn’t you.', form.email);
    else fail(accountProblem(err) ?? 'Couldn’t join just now. Check your internet and try again.');
  } finally { registering = false; }
}
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-out]')) return;
  leave(); leave = () => {};
  if (me && !(await flush()) && !confirm('Some of your work hasn’t been saved to your account yet. It will wait on this computer. Sign out anyway?')) { show(); return; }
  await leaveAccount();
  location.assign('./');                        // a fresh page, so the next person sees nothing of theirs
});
const STATUS = { saving: 'Saving…', saved: 'Saved', offline: 'Not saved yet. Check your internet.' };
watchStatus((s) => { const el = app.querySelector('.status'); if (el) el.textContent = STATUS[s]; });

//   #/teacher   #/teacher/class/{id or all}/{unit}/{lesson}   the same + /edit to change its questions   #/teacher/student/{uid}/{unit}/{lesson}/{class it was opened from}/{step to show}
async function teacherPage(what, which, unit, lesson, from, step) {
  const id = unit && lesson && `${unit}/${lesson}`;
  document.title = 'My classes · AMS Physics';
  app.innerHTML = topbar([]) + '<main class="page wide"><p class="lead">Loading…</p></main>';
  const box = app.querySelector('main');
  try { await (what === 'student' ? studentPage(box, units, which, id, from, step) : what === 'class' && from === 'edit' ? editPage(box, units, me.uid, which, id) : what === 'class' ? classPage(box, units, me.uid, which, id) : classesPage(box, me.uid)); }
  catch (err) { console.warn(err); box.innerHTML = '<p class="lead">Couldn’t load this page. Check your internet, then refresh the page.</p>'; }
}

function show() {
  if (!me) return;
  leave(); leave = () => {};
  const [unitId, slug, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  const u = units.find((x) => x.id === unitId), l = u?.lessons.find((x) => x.id === slug && (!x.soon || isTeacher()));
  if (unitId === 'teacher' && isTeacher()) teacherPage(slug, ...rest);
  else if (l?.soon) soonPage(u, l); else if (l) openLesson(u, l, rest[0]); else if (u) unitPage(u); else homePage();
  scrollTo(0, 0);
}
addEventListener('hashchange', show);
app.innerHTML = '<p class="starting">Loading…</p>';
watchUser((user) => {
  if (registering || (!user && app.querySelector('.login input'))) return;       // don't redraw a form someone is filling in
  enter(user);
});
async function enter(user) {
  leave(); leave = () => {};
  me = null;
  if (!user) { loginPage(); return; }
  try {
    const profile = await getProfile(user.uid);
    if (!profile) { loginPage({ notSetUp: true }); return; }
    [myClasses] = await Promise.all([profile.role === 'student' ? getMyClasses(user.uid) : [], loadFor(user.uid)]);
    me = profile;
  } catch (err) {
    console.warn(err);
    app.innerHTML = '<main class="login"><div class="login-card"><h1>Can’t load your work</h1><p>Check your internet, then try again.</p><button class="btn primary" onclick="location.reload()">Try again</button></div></main>';
    return;
  }
  allowPasting(isTeacher());
  show();
}
