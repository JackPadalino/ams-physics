// Multiple choice, or a guess with no right answer (q.predict).
import Html from '../../../components/Html.jsx';
import Note from '../../../components/Note.jsx';
import { pickChoice } from '../../../lib/questions.js';

export default function ChoiceQuestion({ q, a, onAnswer }) {
  const solved = !q.predict && !!a.ok;
  const lookOf = (choice, i) => {
    if (q.predict) return a.pick === i ? 'picked' : '';
    return solved && choice.ok ? 'right' : a.tried?.includes(i) && !choice.ok ? 'wrong' : '';
  };
  return (
    <>
      <div className={q.figure === 'strip' ? 'choices across' : 'choices'}>
        {q.choices.map((choice, i) => (
          <Choice key={i} text={choice.text} look={lookOf(choice, i)} disabled={solved || lookOf(choice, i) === 'wrong'}
            pressed={q.predict ? a.pick === i : undefined} onClick={() => onAnswer((answer) => pickChoice(q, answer, i))} />
        ))}
      </div>
      <div aria-live="polite"><Feedback q={q} a={a} solved={solved} /></div>
    </>
  );
}

function Choice({ text, look, disabled, pressed, onClick }) {
  return (
    <button className={`choice ${look}`} disabled={disabled} aria-pressed={pressed} onClick={onClick}>
      <span className="mark" aria-hidden="true">{look === 'right' ? '✓' : look === 'wrong' ? '✗' : ''}</span>
      <Html html={text} />
    </button>
  );
}

function Feedback({ q, a, solved }) {
  if (q.predict) return a.pick !== undefined && q.after ? <Note><Html html={q.after} /></Note> : null;
  return a.last === undefined ? null : <Note kind={solved ? 'good' : 'hint'}><Html html={q.choices[a.last].why} /></Note>;
}
