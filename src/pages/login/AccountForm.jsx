// What the sign-in and join forms share: checking that nothing is empty, the waiting button, and showing problems.
// onSend(boxes) does the work. It throws a FormProblem to show a message.
import { useRef, useState } from 'react';
import { FormProblem } from '../../lib/FormProblem.js';
import Note from '../../components/Note.jsx';

export default function AccountForm({ submit, waiting, onSend, children }) {
  const form = useRef(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    if (busy) return;
    const boxes = form.current.elements;
    const empty = [...form.current.querySelectorAll('input')].find((box) => !box.value.trim());
    if (empty) { setProblem('Fill in every box first.'); empty.focus(); return; }
    setBusy(true);
    setProblem('');
    try {
      await onSend(boxes);         // the page changes by itself once they're signed in
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
      if (err instanceof FormProblem) boxes[err.field]?.focus();
    }
  }
  return (
    <form ref={form} noValidate onSubmit={send}>
      {children}
      {problem && <Note kind="hint" role="alert">{problem}</Note>}
      <button className="btn primary" disabled={busy}>{busy ? waiting : submit}</button>
    </form>
  );
}

// Problems with the internet read the same on both forms. Anything else gets the message in `otherwise`.
export const accountProblem = (err, otherwise) => ({
  'auth/network-request-failed': 'Can’t reach the internet. Check your connection and try again.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
})[err.code] ?? otherwise;
