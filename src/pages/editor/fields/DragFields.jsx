import { useRows } from '../../../hooks/useRows.js';
import { newBox } from '../../../lib/questionDraft.js';

export default function DragFields({ draft, onChange }) {
  const { rows, hint, done } = draft, edit = useRows(rows, (next) => onChange({ rows: next }));
  return (
    <>
      <h3>Boxes</h3>
      <small>Students drag each card to its box. To have them put things in order, name the boxes 1st, 2nd, 3rd and put one card in each.</small>
      <div className="opts">
        {rows.map((row) => <BoxRow key={row.key} row={row} onChange={(part) => edit.change(row.key, part)} onRemove={() => edit.remove(row.key)} />)}
      </div>
      <button type="button" className="btn small" onClick={() => edit.add(newBox())}>+ Add a box</button>
      <label>Hint when something is wrong (optional) <input value={hint} onChange={(e) => onChange({ hint: e.target.value })} /></label>
      <label>Message when it’s all right (optional) <input value={done} onChange={(e) => onChange({ done: e.target.value })} /></label>
    </>
  );
}

function BoxRow({ row, onChange, onRemove }) {
  return (
    <div className="opt">
      <input value={row.name} placeholder="Box name" aria-label="Box name" autoFocus={row.isNew} onChange={(e) => onChange({ name: e.target.value })} />
      <button type="button" className="btn small" aria-label="Remove this box" onClick={onRemove}>✕</button>
      <textarea rows={Math.max(2, row.cards.split('\n').length)} placeholder="Cards that belong here, one on each line" aria-label="Cards that belong in this box" value={row.cards} onChange={(e) => onChange({ cards: e.target.value })} />
    </div>
  );
}
