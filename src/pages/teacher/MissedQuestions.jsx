import EmptyState from '../../components/EmptyState.jsx';
import Html from '../../components/Html.jsx';
import { mostMissed } from '../../lib/dashboard.js';

export default function MissedQuestions({ rows }) {
  const missed = mostMissed(rows);
  return (
    <section className="box side-box">
      <h2>📉 Questions the class keeps missing</h2>
      {missed.length ? (
        <ul className="hard-list">
          {missed.map(({ i, q, reached, wrong, rate }) => (
            <li key={q.id}>
              <div><span><b>Step {i + 1}:</b> <Html html={q.prompt} /></span><b>{Math.round(rate * 100)}%</b></div>
              <div className="progress"><i style={{ width: `${rate * 100}%` }} /></div>
              <p>{wrong} of {reached} students missed it on their first try</p>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="Nothing yet">Once at least 2 students answer the same question, the ones they miss on the first try show up here.</EmptyState>}
    </section>
  );
}
