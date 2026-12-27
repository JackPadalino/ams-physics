// Multiple choice, or a guess with no right answer.
import { useRows } from '../../../hooks/useRows.js';
import { newChoice } from '../../../lib/questionDraft.js';

export default function ChoiceFields({ draft, onChange, isGuess }) {
  const { rows, after } = draft, edit = useRows(rows, (next) => onChange({ rows: next }));
  const pickRight = (key) => onChange({ rows: rows.map((r) => ({ ...r, ok: r.key === key })) });
  return (
    <>
      <h3>Choices</h3>
      {!isGuess && <small>Mark the right answer with the circle on its left.</small>}
      <div className="opts">
        {rows.map((row) => (
          <ChoiceRow key={row.key} row={row} isGuess={isGuess} onChange={(part) => edit.change(row.key, part)} onRight={() => pickRight(row.key)} onRemove={() => edit.remove(row.key)} />
        ))}
      </div>
      <button type="button" className="btn small" onClick={() => edit.add(newChoice())}>+ Add a choice</button>
      {isGuess && <label>After they pick (optional) <input value={after} onChange={(e) => onChange({ after: e.target.value })} /></label>}
    </>
  );
}

function ChoiceRow({ row, isGuess, onChange, onRight, onRemove }) {
  return (
    <div className={isGuess ? 'opt' : 'opt marked'}>
      {!isGuess && <input type="radio" name="right" checked={row.ok} aria-label="This is the right answer" onChange={onRight} />}
      <input value={row.text} placeholder="Choice" aria-label="Choice" autoFocus={row.isNew} onChange={(e) => onChange({ text: e.target.value })} />
      <button type="button" className="btn small" aria-label="Remove this choice" onClick={onRemove}>✕</button>
      {!isGuess && <input className="sub" value={row.why} placeholder="What to tell students who pick this (optional)" aria-label="What to tell students who pick this" onChange={(e) => onChange({ why: e.target.value })} />}
    </div>
  );
}
