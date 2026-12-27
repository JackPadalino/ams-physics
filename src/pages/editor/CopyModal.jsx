// Copies this class's version of the lesson to other classes.
import { useState } from 'react';
import Modal from '../../components/Modal.jsx';
import ModalForm from '../../components/ModalForm.jsx';
import { FormProblem } from '../../lib/FormProblem.js';
import { putEdits } from '../../lib/firebase.js';
import { classLabel } from '../../lib/format.js';

export default function CopyModal({ classes, lessonId, edits, onClose }) {
  const [copied, setCopied] = useState(0);
  if (copied) return (
    <Modal title="Copied" onClose={onClose}>
      <p>{copied === 1 ? '1 class has' : `${copied} classes have`} this version of the lesson now.</p>
      <div className="modal-actions"><button className="btn primary" onClick={onClose}>Done</button></div>
    </Modal>
  );
  async function copy(form) {
    const ids = form.getAll('class');
    if (!ids.length) throw new FormProblem('Choose at least one class.');
    await Promise.all(ids.map((id) => putEdits(id, lessonId, edits)));
    setCopied(ids.length);
  }
  return (
    <ModalForm title="Copy to another class" submit="Copy lesson" onSubmit={copy} onClose={onClose} stayOpen>
      <p>These classes will get the same sections and questions for this lesson. It replaces any changes they already have.</p>
      {classes.map((c) => <label key={c.id} className="tickbox"><input type="checkbox" name="class" value={c.id} /> <span>{classLabel(c)}</span></label>)}
    </ModalForm>
  );
}
