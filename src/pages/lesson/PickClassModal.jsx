// A teacher pressed Edit lesson: which class's version should change?
import { Link } from 'react-router-dom';
import Modal from '../../components/Modal.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { getClasses } from '../../lib/firebase.js';
import { classLabel } from '../../lib/format.js';

export default function PickClassModal({ lessonId, onClose }) {
  const { me } = useAccount();
  const { data: classes, failed } = useLoad(() => getClasses(me.uid));
  return (
    <Modal title="Edit lesson" onClose={onClose}>
      <p>{failed ? 'Couldn’t load your classes. Check your internet and try again.'
        : !classes ? 'Loading your classes…'
        : classes.length ? 'Each class has its own version of the lesson. Which class do you want to change?'
        : 'Each class has its own version of the lesson, so make a class first.'}</p>
      {classes && (
        <div className="opts">
          {classes.map((c) => <Link key={c.id} className="btn" to={`/teacher/class/${c.id}/${lessonId}/edit`}>{classLabel(c)}</Link>)}
          {!classes.length && <Link className="btn primary" to="/teacher">Go to My classes</Link>}
        </div>
      )}
      <div className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button></div>
    </Modal>
  );
}
