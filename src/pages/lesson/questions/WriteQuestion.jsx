// An answer in the student's own words. The app doesn't mark it: afterwards they check it against a list.
import Html from '../../../components/Html.jsx';
import Note from '../../../components/Note.jsx';
import { sendWriting } from '../../../lib/questions.js';

export default function WriteQuestion({ q, a, onAnswer }) {
  return (
    <>
      <textarea rows={4} aria-label="Your answer" placeholder={a.sent ? undefined : 'Write in full sentences.'} value={a.text ?? ''}
        onChange={(e) => { const { value } = e.target; onAnswer((answer) => { answer.text = value; }); }} />
      {!a.sent && <button className="btn small" onClick={() => onAnswer((answer) => sendWriting(q, answer))}>Submit answer</button>}
      <div aria-live="polite">
        {a.short && <Note kind="hint">Say a little more. Aim for at least {q.min} words.</Note>}
        {a.sent && <CheckYourself look={q.look} />}
      </div>
    </>
  );
}

function CheckYourself({ look }) {
  if (!look.length) return <Note>Submitted. You can still change it above.</Note>;
  return (
    <div className="note look">
      <b>Read your answer again. Did you…</b>
      <ul>{look.map((item) => <Html as="li" key={item} html={item} />)}</ul>
      You can still change it above.
    </div>
  );
}
