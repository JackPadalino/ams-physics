// The class's name, with the buttons to refresh, edit the lesson, and change or delete the class.
// theClass is missing on the All students page.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { deleteClass, renameClass } from '../../lib/firebase.js';
import { classLabel, many, periodLabel } from '../../lib/format.js';
import ClassModal from './ClassModal.jsx';

export default function ClassHeader({ theClass, lessonId, students, onChanged }) {
  const [open, setOpen] = useState(null);        // which pop-up is showing: 'settings' or 'delete'
  const navigate = useNavigate(), close = () => setOpen(null);

  async function rename(name, period) {
    await renameClass(theClass.id, name, period);
    await onChanged();
  }
  async function remove() {
    await deleteClass(theClass);
    navigate('/teacher');
  }
  return (
    <header className="dash-head">
      <div className="eyebrow">Teacher{theClass && ` · ${periodLabel(theClass.period)}`}</div>
      <h1>{theClass ? theClass.name : 'All students'}</h1>
      <RefreshButton onRefresh={onChanged} />
      {theClass && <>
        <Link className="btn" to={`/teacher/class/${theClass.id}/${lessonId}/edit`}>Edit lesson</Link>
        <button className="btn yellow" onClick={() => setOpen('settings')}>Class settings</button>
      </>}
      {open === 'settings' && <ClassModal theClass={theClass} onSave={rename} onDelete={() => setOpen('delete')} onClose={() => setOpen((now) => now === 'settings' ? null : now)} />}
      {open === 'delete' && (
        <ConfirmModal title={`Delete ${classLabel(theClass)}?`} action="Delete class" onConfirm={remove} onClose={close}>
          Its join code will stop working and {many(students, 'student')} will be taken out of it. Students’ accounts and work are kept. This can’t be undone.
        </ConfirmModal>
      )}
    </header>
  );
}

function RefreshButton({ onRefresh }) {
  const [state, setState] = useState('ready');
  async function refresh() {
    setState('busy');
    setState(await onRefresh() ? 'ready' : 'failed');
  }
  const words = { ready: 'Refresh', busy: 'Loading…', failed: 'Couldn’t refresh. Try again' };
  return <button className="btn" disabled={state === 'busy'} onClick={refresh}>{words[state]}</button>;
}
