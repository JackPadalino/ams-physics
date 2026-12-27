// What a question's answers look like in the editor's list.
import { cardsIn } from '../../lib/questionDraft.js';
import { sentencePieces } from '../../lib/questions.js';

export default function QuestionSummary({ q }) {
  if (q.type === 'write') return <p>At least {q.min} words</p>;
  if (q.type === 'fill') return (
    <p>{sentencePieces(q.text).map((piece, i) => typeof piece === 'string' ? piece : <u key={i}><b>{q.blanks[piece].accept[0]}</b></u>)}</p>
  );
  if (q.type === 'drag') return (
    <ul>{q.bins.map((bin, i) => <li key={i}><b>{bin}:</b> {cardsIn(q, i).join(', ') || 'nothing'}</li>)}</ul>
  );
  return <ul>{q.choices.map((choice, i) => <li key={i} className={choice.ok ? 'yes' : ''}>{choice.ok ? '✓' : '○'} {choice.text}</li>)}</ul>;
}
