// Opens a lesson with the sections and questions its class uses. Students get their own class's version; a teacher
// can look at any class's by adding its id to the address.
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import LoadGate from '../../components/LoadGate.jsx';
import Page from '../../components/Page.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useRecord } from '../../hooks/useProgress.js';
import { useTitle } from '../../hooks/useTitle.js';
import { getEdits } from '../../lib/firebase.js';
import { findLesson, findUnit, lessonId } from '../../lib/lessons.js';
import { changeRecord } from '../../lib/progress.js';
import { fit, withEdits } from '../../lib/versions.js';
import UnitPage from '../unit/UnitPage.jsx';
import ComingSoon from './ComingSoon.jsx';
import Lesson from './Lesson.jsx';

export default function LessonPage() {
  const { unitId, slug, classId } = useParams(), { isTeacher } = useAccount();
  const unit = findUnit(unitId), lesson = findLesson(unitId, slug);
  if (!lesson || (lesson.soon && !isTeacher)) return <UnitPage />;
  return lesson.soon ? <ComingSoon unit={unit} lesson={lesson} /> : <OpenLesson unit={unit} original={lesson} classId={isTeacher ? classId : undefined} />;
}

function OpenLesson({ unit, original, classId }) {
  const { isTeacher, classes, refreshClasses } = useAccount();
  const id = lessonId(unit, original), rec = useRecord(id);
  useTitle(original.title);

  const load = useLoad(async () => {
    const version = async (from) => withEdits(original, from && (await getEdits(from))[id]);
    if (isTeacher) return version(classId);
    try {
      return await version(classes[0]?.id);
    } catch (err) {
      if (err.code !== 'permission-denied') throw err;
      return version((await refreshClasses())[0]?.id);       // they were taken out of that class
    }
  });

  // Match the student's saved place to this version's steps before showing it
  const lesson = load.data, steps = lesson?.steps.map((s) => s.id);
  const matched = !!rec && rec.order?.join() === steps?.join();
  useEffect(() => {
    if (!lesson) return;
    changeRecord(id, (r) => {
      Object.assign(r, fit(lesson, r), { order: steps });
      r.step = Math.min(r.step, steps.length - 1);
      if (isTeacher) r.reached = Math.max(r.reached, steps.length - 1);      // every step is open for them
    });
  }, [lesson, matched]);

  if (lesson && matched) return <Lesson unit={unit} lesson={lesson} classId={classId} />;
  return (
    <Page crumbs={[{ label: unit.title, to: `/${unit.id}` }]}>
      <LoadGate load={load} what="lesson">{() => <p className="lead">Loading…</p>}</LoadGate>
    </Page>
  );
}
