// One question in the editor.
import { useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import Pill from '../../components/Pill.jsx';
import { KIND_NAMES, kindOf } from '../../lib/questionDraft.js';
import MoveButtons from './MoveButtons.jsx';
import QuestionModal from './QuestionModal.jsx';
import QuestionSummary from './QuestionSummary.jsx';

export default function QuestionEditor({ q, i, total, classLabel, onChange, onDelete, onMove }) {
  const [open, setOpen] = useState(null), close = () => setOpen(null);        // which pop-up is showing: 'edit' or 'delete'
  return (
    <article className="edit-q">
      <div>
        <Pill>{KIND_NAMES[kindOf(q)]}</Pill>{q.figure && <> <Pill>Has a picture</Pill></>}
        <h3>{q.prompt}</h3>
        <QuestionSummary q={q} />
      </div>
      <div className="edit-do">
        <button className="btn small" onClick={() => setOpen('edit')}>Edit</button>
        <MoveButtons what="this question" i={i} total={total} onMove={onMove} />
        <button className="btn small" onClick={() => setOpen('delete')}>Delete</button>
      </div>
      {open === 'edit' && <QuestionModal q={q} onSave={onChange} onClose={close} />}
      {open === 'delete' && (
        <ConfirmModal title="Delete this question?" action="Delete question" onConfirm={onDelete} onClose={close}>
          “{q.prompt}” Students in {classLabel} won’t see it anymore, and you won’t see their answers to it.
        </ConfirmModal>
      )}
    </article>
  );
}
