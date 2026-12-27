// Back and Next. Students can't go on until the step is finished; teachers always can.
import { Link } from 'react-router-dom';
import { useAccount } from '../../hooks/useAccount.jsx';
import { questionsDone, tasksDone } from '../../lib/tasks.js';

function whatsLeft(step, rec) {
  if (!tasksDone(step, rec)) return 'Finish the steps under Try it first.';
  if (questionsDone(step, rec)) return '';
  return step.quiz ? 'Answer every question to finish.' : 'Answer the questions to go on.';
}

export default function LessonFoot({ step, rec, isLast, onBack, onNext, onFinish }) {
  const { isTeacher } = useAccount(), left = isTeacher ? '' : whatsLeft(step, rec);
  return (
    <div className="panel-foot">
      <button className="btn" disabled={!rec.step} onClick={onBack}>Back</button>
      <span className="left">{left}</span>
      <button className="btn primary" disabled={!!left} onClick={isLast ? onFinish : onNext}>{isLast ? 'Finish lesson' : 'Next'}</button>
    </div>
  );
}

export function FinishedFoot({ unit, onBack }) {
  return (
    <div className="panel-foot">
      <button className="btn" onClick={onBack}>Look back</button>
      <span className="left" />
      <Link className="btn primary" to={`/${unit.id}`}>Back to the unit</Link>
    </div>
  );
}
