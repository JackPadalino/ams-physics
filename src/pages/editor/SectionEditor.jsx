// One section in the editor: its title and text, its questions, and the buttons to change them.
import { useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import Note from '../../components/Note.jsx';
import Pill from '../../components/Pill.jsx';
import { deleteSection, moveSection, moved, setQuestions, setSection } from '../../lib/lessonEdits.js';
import { SCENES } from '../../lib/versions.js';
import { many } from '../../lib/format.js';
import MoveButtons from './MoveButtons.jsx';
import QuestionEditor from './QuestionEditor.jsx';
import QuestionModal from './QuestionModal.jsx';
import SectionModal from './SectionModal.jsx';

export default function SectionEditor({ lesson, edits, section, i, total, classLabel, onSave }) {
  const [open, setOpen] = useState(null);        // which pop-up is showing: 'edit', 'delete' or 'add'
  const [moveFailed, setMoveFailed] = useState(false);
  const { id, title, questions, isAdded, isChanged } = section, close = () => setOpen(null);
  const saveQuestions = (next) => onSave(setQuestions(lesson, edits, id, next));

  async function move(next) {
    setMoveFailed(false);
    try { await onSave(next); } catch (err) { console.warn(err); setMoveFailed(true); }
  }
  return (
    <section className="box edit-step">
      <div className="edit-head">
        <h2>{i + 1}. {title} {isAdded ? <Pill kind="changed">Added</Pill> : isChanged && <Pill kind="changed">Changed</Pill>}</h2>
        <div className="edit-do">
          <button className="btn small" onClick={() => setOpen('edit')}>{isAdded ? 'Edit section' : 'Edit title'}</button>
          <MoveButtons what="this section" i={i} total={total} onMove={(by) => move(moveSection(lesson, edits, i, by))} />
          <button className="btn small" disabled={total === 1} onClick={() => setOpen('delete')}>Delete section</button>
        </div>
      </div>
      {isAdded && <SectionText section={section} />}
      {moveFailed && <Note kind="hint" role="alert">That didn’t save. Check your internet and try again.</Note>}

      {questions.map((q, n) => (
        <QuestionEditor key={q.id} q={q} i={n} total={questions.length} classLabel={classLabel}
          onChange={(changed) => saveQuestions(questions.with(n, changed))}
          onDelete={() => saveQuestions(questions.toSpliced(n, 1))}
          onMove={(by) => move(setQuestions(lesson, edits, id, moved(questions, n, by)))} />
      ))}
      {!questions.length && <p className="dim">No questions in this section.</p>}
      <button className="btn" onClick={() => setOpen('add')}>+ Add a question</button>

      {open === 'add' && <QuestionModal onSave={(made) => saveQuestions([...questions, made])} onClose={close} />}
      {open === 'edit' && <SectionModal section={section} onSave={(changed) => onSave(setSection(lesson, edits, id, changed))} onClose={close} />}
      {open === 'delete' && (
        <ConfirmModal title="Delete this section?" action="Delete section" onConfirm={() => onSave(deleteSection(lesson, edits, id))} onClose={close}>
          “{title}” and its {questions.length === 1 ? 'question' : many(questions.length, 'question')} will be taken out of the lesson for {classLabel}, and you won’t see students’ answers to them.
        </ConfirmModal>
      )}
    </section>
  );
}

function SectionText({ section }) {
  return (
    <>
      <p className="edit-text">{section.text || <span className="dim">No text yet.</span>}</p>
      <p className="dim">Shows: {SCENES[section.scene].name}</p>
    </>
  );
}
