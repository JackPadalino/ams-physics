import { Link } from 'react-router-dom';
import ProgressBar from '../../components/ProgressBar.jsx';
import { useWork } from '../../hooks/useProgress.js';
import { lessonId } from '../../lib/lessons.js';

export default function UnitCard({ unit }) {
  const work = useWork(), total = unit.lessons.length;
  const done = unit.lessons.filter((l) => work[lessonId(unit, l)]?.done).length;
  return (
    <Link className="card c-orange" to={`/${unit.id}`}>
      <span className="icon">{unit.icon}</span>
      <span className="grow">
        <b className="title">Unit {unit.order}: {unit.title}</b>
        <span className="desc">{unit.description}</span>
        <span className="meta"><ProgressBar value={done} max={total} label={`${unit.title} progress`} /> {done} of {total} lessons done</span>
      </span>
      <span className="btn primary">Open</span>
    </Link>
  );
}
