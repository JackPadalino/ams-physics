// Finding units and lessons. A lesson's id is its unit and its own name together: 'sound/what-is-sound'.
import { units } from '../content/sound.js';

export { units };
export const lessonId = (unit, lesson) => `${unit.id}/${lesson.id}`;
export const findUnit = (unitId) => units.find((u) => u.id === unitId);
export const findLesson = (unitId, slug) => findUnit(unitId)?.lessons.find((l) => l.id === slug);
// every lesson that's built: [{ lesson, id }]
export const readyLessons = units.flatMap((unit) => unit.lessons.filter((l) => !l.soon).map((lesson) => ({ lesson, id: lessonId(unit, lesson) })));
