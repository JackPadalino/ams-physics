// Makes a new section (given the `others`, to choose where it goes), or changes one (given `section`).
// Only the title of an original section can change.
import ModalForm from '../../components/ModalForm.jsx';
import { FormProblem } from '../../lib/FormProblem.js';
import { SCENES } from '../../lib/versions.js';

export default function SectionModal({ section, others, onSave, onClose }) {
  const titleOnly = section && !section.isAdded;

  async function save(form) {
    const title = form.get('heading').trim();
    if (!title) throw new FormProblem('Give the section a title.', 'heading');
    await onSave(titleOnly ? { title } : { title, text: form.get('text').trim(), scene: form.get('scene') }, +form.get('at'));
  }
  return (
    <ModalForm wide askFirst title={!section ? 'New section' : titleOnly ? 'Edit title' : 'Edit section'} submit={section ? 'Save' : 'Add section'} onSubmit={save} onClose={onClose}>
      <label>Title <input name="heading" maxLength={80} defaultValue={section?.title} autoComplete="off" /></label>
      {!titleOnly && <>
        <label>Text (optional)<textarea name="text" rows={5} defaultValue={section?.text} placeholder="What students should read or do in this section" /></label>
        <label>Next to the text, show{' '}
          <select name="scene" defaultValue={section?.scene}>{Object.entries(SCENES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}</select>
        </label>
      </>}
      {others && (
        <label>Where it goes{' '}
          <select name="at" defaultValue={others.length}>
            <option value={0}>First</option>
            {others.map(({ id, title }, i) => <option key={id} value={i + 1}>After {i + 1}. {title}</option>)}
          </select>
        </label>
      )}
    </ModalForm>
  );
}
