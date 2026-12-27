// The pop-up for making a class, or for changing one (when theClass is given).
import ModalForm from '../../components/ModalForm.jsx';
import { FormProblem } from '../../lib/FormProblem.js';

export default function ClassModal({ theClass, onSave, onDelete, onClose }) {
  async function save(form) {
    const name = form.get('title').trim(), period = form.get('period').trim();
    if (!name) throw new FormProblem('Give the class a name.', 'title');
    if (!period) throw new FormProblem('Add the period.', 'period');
    await onSave(name, period);
  }
  return (
    <ModalForm title={theClass ? 'Class settings' : 'New class'} className="class-form" submit={theClass ? 'Save changes' : 'Create class'} onSubmit={save} onClose={onClose}
      extra={theClass && <button type="button" className="linkish danger" onClick={onDelete}>Delete this class</button>}>
      <label>Class name <input name="title" maxLength={60} defaultValue={theClass?.name} placeholder="Physics" autoComplete="off" /></label>
      <label>Period <input name="period" maxLength={20} defaultValue={theClass?.period} placeholder="3" autoComplete="off" /></label>
    </ModalForm>
  );
}
