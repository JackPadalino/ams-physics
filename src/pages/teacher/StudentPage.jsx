// Everything one student answered in a lesson.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import LoadGate from '../../components/LoadGate.jsx';
import Page from '../../components/Page.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useTitle } from '../../hooks/useTitle.js';
import { loadStudent, pickLesson } from '../../lib/dashboard.js';
import { deleteWork } from '../../lib/firebase.js';
import { userName } from '../../lib/format.js';
import NotFound from './NotFound.jsx';
import StepAnswers from './StepAnswers.jsx';
import StudentStats from './StudentStats.jsx';

export default function StudentPage() {
  const { uid, unitId, slug, from = 'all', stepId } = useParams();
  const { lesson, id } = pickLesson(`${unitId}/${slug}`), load = useLoad(() => loadStudent(uid, { lesson, id }));
  const [resetting, setResetting] = useState(false);
  useTitle('My classes');

  const ready = !!load.data;       // once it's loaded, go to the step the teacher clicked
  useEffect(() => { if (ready && stepId) document.getElementById(`step-${stepId}`)?.scrollIntoView({ block: 'start' }); }, [ready]);

  async function reset() {
    await deleteWork(uid, id);
    await load.reload();
  }
  return (
    <Page wide>
      <LoadGate load={load} missing={<NotFound what="student" />}>{({ student, lesson: own, rec }) => (
        <>
          <p className="back"><Link to={`/teacher/class/${from}/${id}`}>← {from === 'all' ? 'All students' : 'Back to the class'}</Link></p>
          <header className="dash-head">
            <div className="eyebrow">Student · {userName(student)}</div>
            <h1>{student.displayName}</h1>
            {rec && <button className="btn" onClick={() => setResetting(true)}>Reset this lesson</button>}
          </header>
          <StudentStats lesson={own} rec={rec} />
          {rec && own.steps.map((step, i) => step.questions?.length > 0 && <StepAnswers key={step.id} step={step} number={i + 1} answers={rec.answers} />)}
          {resetting && (
            <ConfirmModal title="Reset this lesson?" action="Erase answers" onConfirm={reset} onClose={() => setResetting(false)}>
              All of {student.displayName}’s answers in {own.title} will be erased. This can’t be undone.
            </ConfirmModal>
          )}
        </>
      )}</LoadGate>
    </Page>
  );
}
