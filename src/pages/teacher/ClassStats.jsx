// The four big numbers at the top of a class.
import StatTile from '../../components/StatTile.jsx';
import { classAverage, stuckList } from '../../lib/dashboard.js';

export default function ClassStats({ rows, lesson }) {
  const stuck = new Set(stuckList(rows).map((s) => s.student.uid)).size;
  return (
    <section className="stats">
      <StatTile value={stuck} label="Students stuck" color="red" />
      <StatTile value={`${Math.round(classAverage(rows) * 100)}%`} label={`Class average in ${lesson.title}`} color="yellow" />
      <StatTile value={rows.filter((r) => r.rec?.done).length} label="Finished the lesson" color="violet" />
      <StatTile value={rows.length} label={rows.length === 1 ? 'Student' : 'Students'} />
    </section>
  );
}
