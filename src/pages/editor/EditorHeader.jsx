// The lesson's name, with the buttons to preview it, copy it to other classes, or go back to the original.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { classLabel } from '../../lib/format.js';
import CopyModal from './CopyModal.jsx';

export default function EditorHeader({ lesson, lessonId, theClass, others, edits, onReset }) {
  const [open, setOpen] = useState(null);        // which pop-up is showing: 'reset' or 'copy'
  const label = classLabel(theClass), close = () => setOpen(null), isChanged = Object.keys(edits).length > 0;
  return (
    <header className="dash-head">
      <div className="eyebrow">Edit lesson · {label}</div>
      <h1>{lesson.title}</h1>
      {isChanged && <button className="btn" onClick={() => setOpen('reset')}>Use the original lesson</button>}
      {others.length > 0 && <button className="btn" onClick={() => setOpen('copy')}>Copy to another class</button>}
      <Link className="btn yellow" to={`/${lessonId}/${theClass.id}`}>Preview</Link>
      {open === 'copy' && <CopyModal classes={others} lessonId={lessonId} edits={edits} onClose={close} />}
      {open === 'reset' && (
        <ConfirmModal title="Use the original lesson?" action="Erase my changes" onConfirm={onReset} onClose={close}>
          Every section and question you added or changed in this lesson for {label} will be erased. This can’t be undone.
        </ConfirmModal>
      )}
    </header>
  );
}
