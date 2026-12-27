// Makes a new question, or changes one (given `q`). The boxes for each kind are in fields/, and
// lib/questionDraft.js turns what's typed into a question.
import { useState } from 'react';
import ModalForm from '../../components/ModalForm.jsx';
import { FormProblem } from '../../lib/FormProblem.js';
import { newId } from '../../lib/lessonEdits.js';
import { KIND_NAMES, fromDraft, kindOf, stillFits, toDraft } from '../../lib/questionDraft.js';
import ChoiceFields from './fields/ChoiceFields.jsx';
import DragFields from './fields/DragFields.jsx';
import FillFields from './fields/FillFields.jsx';
import WriteFields from './fields/WriteFields.jsx';

const FIELDS = { choice: ChoiceFields, guess: ChoiceFields, write: WriteFields, fill: FillFields, drag: DragFields };

export default function QuestionModal({ q, onSave, onClose }) {
  const [kind, setKind] = useState(q ? kindOf(q) : 'choice');
  const [prompt, setPrompt] = useState(q?.prompt ?? '');
  const [draft, setDraft] = useState(() => toDraft(kind, q));
  const [askAgain, setAskAgain] = useState(false);
  const [changed, setChanged] = useState(false);
  const Fields = FIELDS[kind];

  function pickKind(next) {
    setKind(next);
    setDraft(toDraft(next));
  }
  function changeDraft(part) {
    setDraft({ ...draft, ...part });
    setChanged(true);
  }
  async function save() {
    const text = prompt.trim();
    if (q && !changed && !askAgain && text === q.prompt) return;       // nothing to save
    if (!text) throw new FormProblem('Write the question first.', 'prompt');
    const made = { id: q?.id ?? newId(), prompt: text, ...(q?.figure ? { figure: q.figure } : {}), ...fromDraft(kind, draft, q) };
    if (q && (askAgain || !stillFits(q, made))) made.id = newId();     // a new id, so the old answers no longer count
    await onSave(made);
  }
  return (
    <ModalForm wide askFirst changed={changed} title={q ? 'Edit question' : 'New question'} submit={q ? 'Save question' : 'Add question'} onSubmit={save} onClose={onClose}>
      <div onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); }}>{/* Enter shouldn't save a half-written question */}
        {q ? <small>{KIND_NAMES[kind]}{q.figure && '. The picture stays with this question.'}</small> : <KindPicker kind={kind} onPick={pickKind} />}
        <label>Question<textarea name="prompt" rows={2} data-autofocus value={prompt} onChange={(e) => setPrompt(e.target.value)} /></label>
        <Fields key={kind} draft={draft} onChange={changeDraft} isGuess={kind === 'guess'} />
        {q && <AskAgain checked={askAgain} onChange={setAskAgain} />}
      </div>
    </ModalForm>
  );
}

function KindPicker({ kind, onPick }) {
  return (
    <label>Kind of question{' '}
      <select value={kind} onChange={(e) => onPick(e.target.value)}>
        {Object.entries(KIND_NAMES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

function AskAgain({ checked, onChange }) {
  return (
    <label className="tickbox">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{' '}
      <span>
        Ask students who already answered to answer again
        <small>This always happens if you change the right answer, or how many choices, blanks, boxes or cards there are.</small>
      </span>
    </label>
  );
}
