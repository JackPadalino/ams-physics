// Where a teacher changes a class's version of a lesson: its sections, and the questions in each one.
// Every change saves right away. lib/versions.js says how the changes are stored.
import { useParams } from 'react-router-dom';
import LoadGate from '../../components/LoadGate.jsx';
import Page from '../../components/Page.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useTitle } from '../../hooks/useTitle.js';
import { getClasses, getEdits } from '../../lib/firebase.js';
import { findLesson } from '../../lib/lessons.js';
import NotFound from '../teacher/NotFound.jsx';
import LessonEditor from './LessonEditor.jsx';

export default function LessonEditorPage() {
  const { classId, unitId, slug } = useParams(), { me } = useAccount();
  const lessonId = `${unitId}/${slug}`, lesson = findLesson(unitId, slug);
  useTitle('My classes');
  const load = useLoad(async () => {
    const [classes, edits] = await Promise.all([getClasses(me.uid), getEdits(classId)]);
    const theClass = classes.find((c) => c.id === classId);
    if (!theClass || !lesson || lesson.soon) return null;
    return { theClass, others: classes.filter((c) => c !== theClass), edits: edits[lessonId] ?? {} };
  });
  return (
    <Page wide>
      <LoadGate load={load} missing={<NotFound what="class or lesson" />}>
        {({ theClass, others, edits }) => <LessonEditor lesson={lesson} lessonId={lessonId} theClass={theClass} others={others} savedEdits={edits} />}
      </LoadGate>
    </Page>
  );
}
