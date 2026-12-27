import { useState } from 'react';
import { Link } from 'react-router-dom';
import { putEdits } from '../../lib/firebase.js';
import { classLabel } from '../../lib/format.js';
import { addSection, sectionsOf } from '../../lib/lessonEdits.js';
import EditorHeader from './EditorHeader.jsx';
import SectionEditor from './SectionEditor.jsx';
import SectionModal from './SectionModal.jsx';

export default function LessonEditor({ lesson, lessonId, theClass, others, savedEdits }) {
  const [edits, setEdits] = useState(savedEdits);
  const [adding, setAdding] = useState(false);
  const label = classLabel(theClass), sections = sectionsOf(lesson, edits);

  // Every change goes through here: save({ ...new edits }), usually made by a function in lib/lessonEdits.js
  async function save(next) {
    await putEdits(theClass.id, lessonId, next);
    setEdits(next);
  }
  async function add(section, at) {
    await save(addSection(lesson, edits, section, at));
    setTimeout(() => document.querySelectorAll('.edit-step')[at]?.scrollIntoView({ block: 'center' }));
  }
  return (
    <>
      <p className="back"><Link to={`/teacher/class/${theClass.id}/${lessonId}`}>← {label}</Link></p>
      <EditorHeader lesson={lesson} lessonId={lessonId} theClass={theClass} others={others} edits={edits} onReset={() => save({})} />
      <p className="how">Changes save right away, for {label} only. Students see them the next time they open the lesson.</p>
      {sections.map((section, i) => (
        <SectionEditor key={section.id} lesson={lesson} edits={edits} section={section} i={i} total={sections.length} classLabel={label} onSave={save} />
      ))}
      <button className="btn yellow" onClick={() => setAdding(true)}>+ Add a section</button>
      {adding && <SectionModal others={sections} onSave={add} onClose={() => setAdding(false)} />}
    </>
  );
}
