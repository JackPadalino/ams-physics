// One class's dashboard for a lesson, or every student's when the class in the address is "all".
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../../components/EmptyState.jsx';
import LoadGate from '../../components/LoadGate.jsx';
import Page from '../../components/Page.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useTitle } from '../../hooks/useTitle.js';
import { loadClass, pickLesson } from '../../lib/dashboard.js';
import ClassHeader from './ClassHeader.jsx';
import ClassStats from './ClassStats.jsx';
import JoinStrip from './JoinStrip.jsx';
import MissedQuestions from './MissedQuestions.jsx';
import NotFound from './NotFound.jsx';
import ProgressGrid from './ProgressGrid.jsx';
import StuckStudents from './StuckStudents.jsx';

export default function ClassPage() {
  const { classId, unitId, slug } = useParams(), { me } = useAccount();
  const current = pickLesson(`${unitId}/${slug}`), load = useLoad(() => loadClass(me.uid, classId, current));
  useTitle('My classes');
  return (
    <Page wide>
      <LoadGate load={load} missing={<NotFound what="class" />}>{({ theClass, steps, rows }) => {
        // where a student's answers are, opened at one step if it's given
        const answersPath = (student, step) => `/teacher/student/${student.uid}/${current.id}/${classId}${step ? `/${step.id}` : ''}`;
        return (
          <>
            <p className="back"><Link to="/teacher">← My classes</Link></p>
            <ClassHeader theClass={theClass} lessonId={current.id} students={rows.length} onChanged={load.reload} />
            {theClass && <JoinStrip code={theClass.code} />}
            <ClassStats rows={rows} lesson={current.lesson} />
            {!rows.length ? <NobodyYet theClass={theClass} /> : (
              <div className="dash">
                <ProgressGrid theClass={theClass} classId={classId} current={current} steps={steps} rows={rows} answersPath={answersPath} onChanged={load.reload} />
                <div className="side">
                  <StuckStudents rows={rows} answersPath={answersPath} />
                  <MissedQuestions rows={rows} />
                </div>
              </div>
            )}
          </>
        );
      }}</LoadGate>
    </Page>
  );
}

function NobodyYet({ theClass }) {
  return (
    <div className="box">
      {theClass ? <EmptyState title="Nobody has joined yet" icon="👥">Give your students the code <b>{theClass.code}</b>.</EmptyState>
        : <EmptyState title="No students yet" icon="👥">Students show up here when they join one of your classes.</EmptyState>}
    </div>
  );
}
