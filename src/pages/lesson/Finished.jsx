// The "Lesson complete" page: the score, what they can do now, and what they wrote.
import Html from '../../components/Html.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { startOver } from '../../lib/progress.js';
import { tally } from '../../lib/questions.js';

export default function Finished({ id, lesson, rec }) {
  const { isTeacher } = useAccount(), score = tally(lesson, rec);
  const wrote = lesson.steps.flatMap((s) => s.questions ?? []).filter((q) => q.type === 'write' && rec.answers[q.id]?.text?.trim());
  const again = () => { if (confirm('Start over? This erases your answers for this lesson.')) startOver(id); };
  return (
    <div className="finish">
      <p className="score">You got <b>{score.first} of {score.marked}</b> right on your first try.</p>
      <h2>Now you can…</h2>
      <ul>{lesson.goals.map((goal) => <li key={goal}>{goal}</li>)}</ul>
      {wrote.length > 0 && <h2>What you wrote</h2>}
      {wrote.map((q) => (
        <div className="wrote" key={q.id}>
          <Html as="b" html={q.prompt} />
          <blockquote>{rec.answers[q.id].text}</blockquote>
        </div>
      ))}
      {isTeacher && <button className="linkish" onClick={again}>Start this lesson over</button>}
    </div>
  );
}
