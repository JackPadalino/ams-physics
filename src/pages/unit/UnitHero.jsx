// The top of a unit page: its name, how much is done, and a button for the next lesson.
import { Link } from 'react-router-dom';
import ProgressBar from '../../components/ProgressBar.jsx';
import { useWork } from '../../hooks/useProgress.js';
import { lessonId } from '../../lib/lessons.js';
import { hasStarted } from '../../lib/progress.js';

export default function UnitHero({ unit, next }) {
  const work = useWork(), total = unit.lessons.length;
  const done = unit.lessons.filter((l) => work[lessonId(unit, l)]?.done).length;
  return (
    <section className="hero">
      <div>
        <h1 className="big">Unit {unit.order}: {unit.title}</h1>
        <p className="lead">{unit.description}</p>
      </div>
      <div className="hero-side">
        <div className="row"><span>Unit progress</span><b>{done} of {total} lessons</b></div>
        <ProgressBar value={done} max={total} label="Unit progress" />
        {next
          ? <Link className="btn primary wide" to={`/${lessonId(unit, next)}`}>{hasStarted(work[lessonId(unit, next)]) ? 'Continue' : 'Start'}: {next.title}</Link>
          : <p className="allset">You’ve finished every lesson that’s ready.</p>}
      </div>
    </section>
  );
}
