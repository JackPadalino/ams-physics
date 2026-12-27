// "Who's where": a row for each student and a square for each step.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { removeMember } from '../../lib/firebase.js';
import { classLabel } from '../../lib/format.js';
import { readyLessons } from '../../lib/lessons.js';
import GridLegend from './GridLegend.jsx';
import GridRow from './GridRow.jsx';

export default function ProgressGrid({ theClass, classId, current, steps, rows, answersPath, onChanged }) {
  const [removing, setRemoving] = useState(null);        // the student a teacher is about to take out of the class
  async function remove() {
    await removeMember(theClass.id, removing.uid);
    await onChanged();
  }
  return (
    <section className="box grid-box">
      <div className="grid-head"><h2>Who’s where</h2><LessonTabs classId={classId} current={current} /></div>
      <div className={`grid-scroll c-${current.lesson.color}`}>
        <table className="grid">
          <thead>
            <tr>
              <th>Student</th>
              {steps.map((step, i) => <th key={step.id} title={step.title}>{i + 1}</th>)}
              <th>First try</th><th>Written</th><th>Last on</th>
              {theClass && <th><span className="sr">Remove</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => <GridRow key={row.student.uid} row={row} steps={steps} answersPath={answersPath} onRemove={theClass && (() => setRemoving(row.student))} />)}
          </tbody>
        </table>
      </div>
      <GridLegend />
      {removing && (
        <ConfirmModal title={`Remove ${removing.displayName}?`} action="Remove" onConfirm={remove} onClose={() => setRemoving(null)}>
          They’ll be taken out of {classLabel(theClass)}. Their work is kept, and they can join again with the code.
        </ConfirmModal>
      )}
    </section>
  );
}

function LessonTabs({ classId, current }) {
  return (
    <div className="tabs">
      {readyLessons.map(({ lesson, id }, i) => (
        <Link key={id} className={`c-${lesson.color}`} to={`/teacher/class/${classId}/${id}`} aria-current={id === current.id ? 'page' : undefined}>{i + 1}. {lesson.title}</Link>
      ))}
    </div>
  );
}
