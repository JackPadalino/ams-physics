// One student in the grid. Each square opens their answers at that step.
import { Link } from 'react-router-dom';
import { stepStatus } from '../../lib/dashboard.js';
import { dateAndTime, dateOnly, userName } from '../../lib/format.js';
import { tally } from '../../lib/questions.js';

export default function GridRow({ row: { student, rec, lesson }, steps, answersPath, onRemove }) {
  const score = tally(lesson, rec);
  return (
    <tr>
      <td><Link className="grid-name" to={answersPath(student)}>{student.displayName}<span>{userName(student)}</span></Link></td>
      {steps.map((step, i) => <StepCell key={step.id} step={step} number={i + 1} student={student} rec={rec} lesson={lesson} to={answersPath(student, step)} />)}
      <td className="sum">{rec && `${score.first} / ${score.marked}`}</td>
      <td className="sum">{rec && `${score.wrote} / ${score.write}`}</td>
      <td className="sum" title={dateAndTime(rec?.at)}>{dateOnly(rec?.at)}</td>
      {onRemove && <td><button className="linkish" aria-label={`Remove ${student.displayName} from this class`} onClick={onRemove}>Remove</button></td>}
    </tr>
  );
}

function StepCell({ step, number, student, rec, lesson, to }) {
  const i = lesson.steps.findIndex((s) => s.id === step.id);       // where it is in this student's own version
  if (i < 0) return <td className="dim" title="Not in this student’s version of the lesson">–</td>;
  const status = stepStatus(lesson, rec, i), says = `${student.displayName}, step ${number}, ${step.title}: ${status.says}`;
  return <td><Link className={`cell ${status.is}`} to={to} title={says} aria-label={says}>{status.text}</Link></td>;
}
