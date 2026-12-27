// What a student answered to one question, for the teacher to read.
import Html from '../../components/Html.jsx';
import Pill from '../../components/Pill.jsx';
import { sentencePieces } from '../../lib/questions.js';

export default function AnswerReview({ q, a = {} }) {
  if (q.type === 'write') return a.text?.trim() ? <Written a={a} /> : <NoAnswer />;
  if (q.type === 'fill') return a.typed ? <Filled q={q} a={a} /> : <NoAnswer />;
  if (q.type === 'drag') return a.ok || a.missed ? <Mark a={a} /> : <NoAnswer />;
  if (q.predict) return a.pick === undefined ? <NoAnswer /> : <Html as="p" html={q.choices[a.pick].text} />;
  return a.last === undefined ? <NoAnswer /> : <Chosen q={q} a={a} />;
}

const NoAnswer = () => <p className="dim">No answer yet.</p>;

function Mark({ a }) {
  return a.ok ? <Pill kind="good">{a.first ? 'Right on the first try' : 'Right after another try'}</Pill> : <Pill>Not right yet</Pill>;
}
function Written({ a }) {
  return <><blockquote>{a.text}</blockquote>{!a.sent && <p className="dim">Not submitted yet.</p>}</>;
}
function Filled({ q, a }) {
  return (
    <>
      <p>{sentencePieces(q.text).map((piece, i) => typeof piece === 'string' ? <Html key={i} html={piece} /> : <u key={i}>{a.typed[piece] || '…'}</u>)}</p>
      <Mark a={a} />
    </>
  );
}
function Chosen({ q, a }) {
  return (
    <>
      {(a.tried ?? []).map((i) => <p key={i} className="missed">✗ <Html html={q.choices[i].text} /></p>)}
      {a.ok && <p>✓ <Html html={q.choices[a.last].text} /></p>}
      <Mark a={a} />
    </>
  );
}
