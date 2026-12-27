import { useRef, useState } from 'react';
import Note from '../../components/Note.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { CODE_LENGTH, cleanCode } from '../../lib/firebase.js';

export default function JoinCodeForm({ onJoined }) {
  const { classes, joinAnother } = useAccount();
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef(null);

  async function join(e) {
    e.preventDefault();
    const code = cleanCode(typed), stop = (message) => { setProblem(message); setBusy(false); box.current?.focus(); };
    if (code.length !== CODE_LENGTH) return stop(`Codes have ${CODE_LENGTH} letters and numbers. Check yours and try again.`);
    if (classes.some((c) => c.code === code)) return stop('You’re already in that class.');
    setBusy(true);
    try {
      if (!await joinAnother(code)) return stop('No class has that code. Check it with your teacher.');
      setTyped(''); setProblem(''); setBusy(false);
      onJoined?.();
    } catch (err) {
      console.warn(err);
      stop('Couldn’t join just now. Check your internet and try again.');
    }
  }
  return (
    <form id="join" onSubmit={join}>
      <label>Class code <input ref={box} name="code" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck="false" required /></label>
      <button className={classes.length ? 'btn' : 'btn primary'} disabled={busy}>{busy ? 'Joining…' : 'Join'}</button>
      {problem && <Note kind="hint" role="alert">{problem}</Note>}
    </form>
  );
}
