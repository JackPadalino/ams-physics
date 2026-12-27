// A sentence with blanks to type in.
import { useState } from 'react';
import Html from '../../../components/Html.jsx';
import Note from '../../../components/Note.jsx';
import { checkBlanks, sentencePieces } from '../../../lib/questions.js';

export default function FillQuestion({ q, a, onAnswer }) {
  const [edited, setEdited] = useState([]);       // blanks changed since the last check: no longer shown as wrong

  function type(i, value) {
    setEdited([...edited, i]);
    onAnswer((answer) => { (answer.typed ??= [])[i] = value; });
  }
  function check() {
    if (a.ok) return;
    setEdited([]);
    onAnswer((answer) => checkBlanks(q, answer));
  }
  return (
    <>
      {q.bank && <p className="bank-words"><b>Word bank:</b> {q.bank.join(', ')}</p>}
      <p className="fill">
        {sentencePieces(q.text).map((piece, i) => typeof piece === 'string' ? <Html key={i} html={piece} />
          : <Blank key={i} number={piece + 1} value={a.typed?.[piece] ?? ''} right={!!a.good?.[piece]} wrong={!!a.bad?.[piece] && !edited.includes(piece)}
              onType={(value) => type(piece, value)} onEnter={check} />)}
      </p>
      {!a.ok && <button className="btn small" onClick={check}>Check</button>}
      <div aria-live="polite">
        {a.ok ? <Note kind="good">All correct.</Note> : a.bad?.some(Boolean) && <Hints blanks={q.blanks} bad={a.bad} />}
      </div>
    </>
  );
}

function Blank({ number, value, right, wrong, onType, onEnter }) {
  return (
    <input type="text" className={right ? 'right' : wrong ? 'wrong' : ''} aria-label={`Blank ${number}`} aria-invalid={wrong || undefined}
      value={value} readOnly={right} autoComplete="off" autoCapitalize="none" spellCheck="false"
      onChange={(e) => onType(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onEnter(); }} />
  );
}

function Hints({ blanks, bad }) {
  return (
    <div className="note hint">
      {blanks.map((blank, i) => bad[i] && <div key={i}>Blank {i + 1}: <Html html={blank.hint} /></div>)}
    </div>
  );
}
