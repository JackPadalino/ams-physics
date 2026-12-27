// Asks "are you sure?", then does it. Cancel comes first, so it's focused: it's the safe choice.
import { useState } from 'react';
import Modal from './Modal.jsx';
import Note from './Note.jsx';

export default function ConfirmModal({ title, action, onConfirm, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function go() {
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      console.warn(err);
      setFailed(true);
      setBusy(false);
    }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <p>{children}</p>
      {failed && <Note kind="hint" role="alert">That didn’t work. Check your internet and try again.</Note>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn danger-btn" disabled={busy} onClick={go}>{action}</button>
      </div>
    </Modal>
  );
}
