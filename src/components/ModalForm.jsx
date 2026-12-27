// A pop-up with a form in it. onSubmit gets the form's FormData and does the work; the pop-up closes when it's done.
// If something is wrong with what was typed, onSubmit throws a FormProblem and its message shows in the pop-up.
//   askFirst   ask before closing if something was typed   (`changed` says so for changes that aren't typing)
//   stayOpen   don't close when it's done, because the parent shows something else instead
//   extra      something to put beside the buttons
import { useEffect, useRef, useState } from 'react';
import { FormProblem } from '../lib/FormProblem.js';
import Modal from './Modal.jsx';
import Note from './Note.jsx';

export default function ModalForm({ title, wide, submit, onSubmit, onClose, askFirst = false, changed = false, stayOpen = false, extra, className, children }) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState(false);
  const form = useRef(null), note = useRef(null);
  useEffect(() => { note.current?.scrollIntoView({ block: 'nearest' }); }, [problem]);

  const cancel = () => {
    if (askFirst && (typed || changed) && !confirm('Close without saving? Your changes will be lost.')) return;
    onClose();
  };
  async function send(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem('');
    try {
      await onSubmit(new FormData(form.current));
      if (!stayOpen) onClose();
    } catch (err) {
      if (err instanceof FormProblem) form.current?.elements[err.field]?.focus();
      else console.warn(err);
      setProblem(err instanceof FormProblem ? err.message : 'That didn’t save. Check your internet and try again.');
      setBusy(false);
    }
  }

  return (
    <Modal title={title} wide={wide} onClose={cancel}>
      <form ref={form} className={className} noValidate onSubmit={send} onInput={() => setTyped(true)}>
        {children}
        {problem && <Note kind="hint" role="alert" ref={note}>{problem}</Note>}
        <div className="modal-actions">
          {extra}
          <button type="button" className="btn" onClick={cancel}>Cancel</button>
          <button className="btn primary" disabled={busy}>{submit}</button>
        </div>
      </form>
    </Modal>
  );
}
