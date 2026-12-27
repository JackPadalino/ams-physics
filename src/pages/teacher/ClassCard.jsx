import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { many, periodLabel } from '../../lib/format.js';

const COLORS = ['c-orange', 'c-blue', 'c-violet'];

export default function ClassCard({ theClass, number, isNew }) {
  const card = useRef(null);
  useEffect(() => { if (isNew) card.current.scrollIntoView({ block: 'center' }); }, [isNew]);
  return (
    <article ref={card} className={`box class-card ${COLORS[number % 3]}${isNew ? ' fresh' : ''}`}>
      <div className="eyebrow">{periodLabel(theClass.period)}</div>
      <h2><Link to={`/teacher/class/${theClass.id}`}>{theClass.name}</Link></h2>
      <p>{many(theClass.size, 'student')}</p>
      <div className="code"><span>Join code</span><b>{theClass.code}</b></div>
    </article>
  );
}
