// Loads what the teacher's pages show, and works out how students are doing.
import { getClasses, getEdits, getEveryone, getMembers, getProfile, getWork } from './firebase.js';
import { byLastName, many } from './format.js';
import { readyLessons } from './lessons.js';
import { isAnswered, isMarked } from './questions.js';
import { fit, lessonsFor, withEdits } from './versions.js';

const getStudents = async () => (await getEveryone()).filter((p) => p.role === 'student').sort(byLastName);
export const pickLesson = (id) => readyLessons.find((x) => x.id === id) ?? readyLessons[0];

// ---------- loading ----------
// My classes: { classes: [{ ...class, size }], students (how many), loose (how many aren't in a class) }
export async function loadClasses(teacherId) {
  const [classes, members, students] = await Promise.all([getClasses(teacherId), getMembers(), getStudents()]);
  classes.sort((a, b) => a.period.localeCompare(b.period, undefined, { numeric: true }) || a.name.localeCompare(b.name));
  const real = new Set(students.map((s) => s.uid)), ids = new Set(classes.map((c) => c.id));
  const placed = new Set(members.filter((m) => ids.has(m.classId)).map((m) => m.uid));
  return {
    classes: classes.map((c) => ({ ...c, size: members.filter((m) => m.classId === c.id && real.has(m.uid)).length })),
    students: students.length,
    loose: students.filter((s) => !placed.has(s.uid)).length,
  };
}

// One class's dashboard, or every student's when classId is 'all'. Null if there's no such class.
//   { theClass, steps (the grid's columns), rows: [{ student, rec, lesson (the version that student sees) }] }
export async function loadClass(teacherId, classId, { lesson, id }) {
  const every = classId === 'all';
  const [classes, members, everyone] = await Promise.all([every ? [] : getClasses(teacherId), getMembers(), getStudents()]);
  const theClass = classes.find((c) => c.id === classId);
  if (!every && !theClass) return null;
  const students = every ? everyone : everyone.filter((p) => members.some((m) => m.uid === p.uid && m.classId === classId));
  const [lessonOf, work, edits] = await Promise.all([
    lessonsFor(lesson, id, members, students.map((p) => p.uid)),
    Promise.all(students.map((p) => getWork(p.uid))),
    every ? {} : getEdits(classId),
  ]);
  const rows = students.map((student, i) => {
    const own = lessonOf(student.uid);
    return { student, rec: fit(own, work[i][id]), lesson: own };
  });
  return { theClass, steps: withEdits(lesson, edits[id]).steps, rows };
}

// One student's answers in a lesson: { student, lesson, rec }. Null if there's no such student.
export async function loadStudent(uid, { lesson, id }) {
  const [student, work, members] = await Promise.all([getProfile(uid), getWork(uid), getMembers()]);
  if (!student) return null;
  const own = (await lessonsFor(lesson, id, members, [uid]))(uid);
  return { student, lesson: own, rec: fit(own, work[id]) };
}

// ---------- working things out ----------
// Marked questions a student got wrong and hasn't put right yet
const missed = (a) => !!(a?.tried?.length || a?.missed);
const wrongNow = (step, rec) => (step.questions ?? []).filter((q) => isMarked(q) && missed(rec?.answers?.[q.id]) && !rec.answers[q.id].ok);

// One square of the grid, how a student is doing on one step: { is (its style), text, says (for screen readers) }
export function stepStatus(lesson, rec, i) {
  if (!rec || (!rec.done && i > rec.reached)) return { is: 'unstarted', text: '', says: 'not started' };
  const questions = lesson.steps[i].questions ?? [], passed = rec.done || i < rec.reached;
  const answered = questions.filter((q) => isAnswered(q, rec.answers[q.id])).length;
  if (passed && answered === questions.length) return { is: 'done', text: '✓', says: 'finished' };
  if (wrongNow(lesson.steps[i], rec).length) return { is: 'stuck', text: '!', says: 'stuck' };
  if (passed) return { is: 'doing', text: answered, says: `went past it with ${answered} of ${questions.length} questions answered, because the section was changed later` };
  return { is: 'doing', text: answered, says: `working, ${many(answered, 'question')} answered` };
}

// Every question a student is stuck on right now: [{ student, i (step number from 0), step, q }]
export const stuckList = (rows) => rows.flatMap(({ student, rec, lesson }) => !rec || rec.done ? []
  : lesson.steps.flatMap((step, i) => wrongNow(step, rec).map((q) => ({ student, i, step, q }))));

// The questions most students got wrong on their first try, once at least 2 students have tried them
export function mostMissed(rows) {
  const found = {};
  for (const { rec, lesson } of rows) lesson.steps.forEach((step, i) => {
    for (const q of (step.questions ?? []).filter(isMarked)) {
      const a = rec?.answers?.[q.id];
      if (!a || !(a.ok || missed(a))) continue;
      const x = (found[q.id] ??= { i, q, reached: 0, wrong: 0 });
      x.reached++;
      if (!a.first) x.wrong++;
    }
  });
  return Object.values(found).map((x) => ({ ...x, rate: x.wrong / x.reached })).filter((x) => x.reached >= 2 && x.wrong)
    .sort((a, b) => b.rate - a.rate || b.reached - a.reached).slice(0, 5);
}

// How far through the lesson the class is, from 0 to 1
export function classAverage(rows) {
  const share = ({ rec, lesson }) => !rec ? 0 : rec.done ? 1 : rec.reached / lesson.steps.length;
  return rows.length ? rows.reduce((sum, row) => sum + share(row), 0) / rows.length : 0;
}
