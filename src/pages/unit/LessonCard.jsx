// One lesson in the list. Lessons that aren't built yet can only be opened by a teacher.
import { Link } from 'react-router-dom';
import Pill from '../../components/Pill.jsx';
import ProgressBar from '../../components/ProgressBar.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useRecord } from '../../hooks/useProgress.js';
import { lessonId } from '../../lib/lessons.js';
import { hasStarted } from '../../lib/progress.js';

export default function LessonCard({ unit, lesson, number, isNext }) {
  const { isTeacher } = useAccount();
  const id = lessonId(unit, lesson), rec = useRecord(id), started = hasStarted(rec), done = !!rec?.done;
  const look = `card c-${lesson.color}`;

  const about = (
    <>
      <span className="icon">{lesson.icon}</span>
      <span className="grow">
        <b className="title">Lesson {number}: {lesson.title} {done ? <Pill kind="good">✓ Done</Pill> : started && <Pill>In progress</Pill>}</b>
        <span className="desc">{lesson.description}</span>
        {!lesson.soon && <LessonProgress lesson={lesson} rec={started ? rec : null} />}
      </span>
    </>
  );
  if (lesson.soon) return isTeacher
    ? <Link className={`${look} soon`} to={`/${id}`}>{about}<span className="btn">Look inside</span></Link>
    : <div className={`${look} soon`}>{about}<span className="btn off">Coming soon</span></div>;
  return (
    <Link className={`${look}${isNext ? ' current' : ''}`} to={`/${id}`}>
      {about}
      <span className={isNext ? 'btn primary' : 'btn'}>{done ? 'Review' : started ? 'Continue' : 'Start'}</span>
    </Link>
  );
}

function LessonProgress({ lesson, rec }) {
  const count = rec?.order?.length ?? lesson.steps.length;       // their class may have more or fewer steps
  return (
    <span className="meta">
      <ProgressBar value={rec?.done ? count : rec?.reached ?? 0} max={count} label={`${lesson.title} progress`} /> {count} steps, about {lesson.minutes} minutes
    </span>
  );
}
