// The top of the words: the lesson's name, a button for each step, and the step's title.
import { useAccount } from '../../hooks/useAccount.jsx';

export default function LessonHead({ lesson, number, rec, title, heading, onGoTo, onEdit }) {
  const { isTeacher } = useAccount();
  return (
    <div className="panel-head">
      <div className="lesson-name">
        Lesson {number}: {lesson.title}
        {isTeacher && <> <button className="btn small" onClick={onEdit}>Edit lesson</button></>}
      </div>
      <nav className="steps" aria-label="Steps">
        {lesson.steps.map((step, i) => <StepButton key={step.id} step={step} i={i} rec={rec} onClick={() => onGoTo(i)} />)}
      </nav>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
    </div>
  );
}

function StepButton({ step, i, rec, onClick }) {
  const isNow = i === rec.step, passed = i < rec.reached || rec.done, locked = i > rec.reached && !rec.done;
  return (
    <button className={isNow ? 'now' : passed ? 'ok' : ''} disabled={locked} onClick={onClick}
      title={step.title} aria-label={`Step ${i + 1}: ${step.title}`} aria-current={isNow ? 'step' : undefined}>{i + 1}</button>
  );
}
