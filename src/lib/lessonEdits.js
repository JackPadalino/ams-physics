// Changing a class's version of a lesson. `edits` is what's saved for the class (lib/versions.js says what's in it).
// Each function gives back new edits and never changes the old ones.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const originalStep = (lesson, id) => lesson.steps.find((s) => s.id === id);
const originalOrder = (lesson) => lesson.steps.map((s) => s.id);
export const newId = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// The class's sections in order: { id, title, text, scene, questions, isAdded, isChanged }
export function sectionsOf(lesson, edits) {
  return (edits.order ?? originalOrder(lesson)).map((id) => {
    const original = originalStep(lesson, id), own = edits.sections?.[id], questions = edits.questions?.[id];
    return {
      id, title: own?.title ?? original.title, text: own?.text, scene: own?.scene,
      questions: questions ?? original?.questions ?? [],
      isAdded: !original, isChanged: !!(own || questions),
    };
  });
}

// Keeps only what's different from the original lesson
function tidy(lesson, { order = originalOrder(lesson), questions = {}, sections = {} }) {
  const keep = (all, isDifferent) => Object.fromEntries(Object.entries(all).filter(([id, x]) => order.includes(id) && isDifferent(x, originalStep(lesson, id))));
  const next = {
    order: same(order, originalOrder(lesson)) ? {} : order,
    questions: keep(questions, (list, original) => !same(list, original?.questions ?? [])),
    sections: keep(sections, (section, original) => !original || section.title !== original.title),
  };
  return Object.fromEntries(Object.entries(next).filter(([, x]) => Object.keys(x).length));
}

const orderOf = (lesson, edits) => edits.order ?? originalOrder(lesson);
export function moved(list, from, by) {
  const next = [...list];
  [next[from], next[from + by]] = [next[from + by], next[from]];
  return next;
}
export const setQuestions = (lesson, edits, id, questions) => tidy(lesson, { ...edits, questions: { ...edits.questions, [id]: questions } });
export const setSection = (lesson, edits, id, section) => tidy(lesson, { ...edits, sections: { ...edits.sections, [id]: section } });
export const addSection = (lesson, edits, section, at) => {
  const id = newId();
  return tidy(lesson, { ...edits, order: orderOf(lesson, edits).toSpliced(at, 0, id), sections: { ...edits.sections, [id]: section } });
};
export const deleteSection = (lesson, edits, id) => tidy(lesson, { ...edits, order: orderOf(lesson, edits).filter((x) => x !== id) });
export const moveSection = (lesson, edits, from, by) => tidy(lesson, { ...edits, order: moved(orderOf(lesson, edits), from, by) });
