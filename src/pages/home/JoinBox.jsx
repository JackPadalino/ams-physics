// A student's classes, and the box for a join code.
import { useState } from 'react';
import { useAccount } from '../../hooks/useAccount.jsx';
import { CODE_LENGTH } from '../../lib/firebase.js';
import { classLabel } from '../../lib/format.js';
import JoinCodeForm from './JoinCodeForm.jsx';

export default function JoinBox() {
  const { classes } = useAccount();
  const [open, setOpen] = useState(false);
  if (!classes.length) return (
    <section className="join">
      <h2>Join your class</h2>
      <p>Type the {CODE_LENGTH}-character code your teacher gave you.</p>
      <JoinCodeForm />
    </section>
  );
  return (
    <section className="join in">
      <p>{classes.length > 1 ? 'Your classes' : 'Your class'}: <b>{classes.map(classLabel).join(', ')}</b></p>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Join another class</summary>
        <JoinCodeForm onJoined={() => setOpen(false)} />
      </details>
    </section>
  );
}
