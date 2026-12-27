import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState.jsx';
import Html from '../../components/Html.jsx';
import { stuckList } from '../../lib/dashboard.js';

export default function StuckStudents({ rows, answersPath }) {
  const stuck = stuckList(rows);
  return (
    <section className="box side-box">
      <h2>🚨 Stuck students</h2>
      {stuck.length ? (
        <ul className="stuck-list">
          {stuck.map(({ student, i, step, q }) => (
            <li key={`${student.uid} ${q.id}`}>
              <span className="cell stuck" title={`Step ${i + 1}`}>{i + 1}</span>
              <div><b>{student.displayName}</b><p>{step.title}: “<Html html={q.prompt} />”</p></div>
              <Link className="btn small" to={answersPath(student, step)}>Open</Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="Nobody’s stuck">Students show up here when they get a question wrong and haven’t fixed it yet.</EmptyState>}
    </section>
  );
}
