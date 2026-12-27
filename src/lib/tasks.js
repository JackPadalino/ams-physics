// The "Try it" list: which tasks are done, and whether a step is finished.
import { isAnswered } from './questions.js';

const taskKey = (step, task) => `${step.id}/${task.id}`;
export const isTaskDone = (step, rec, task) => !!rec.tasks[taskKey(step, task)];
export const tasksDone = (step, rec) => (step.tasks ?? []).every((t) => isTaskDone(step, rec, t));
export const questionsDone = (step, rec) => (step.questions ?? []).every((q) => isAnswered(q, rec.answers[q.id]));

// When something happens in the scene, gives the key of the one task it finishes, if any.
export function taskDoneBy(step, done, name, detail) {
  const task = (step.tasks ?? []).find((t) => !done[taskKey(step, t)] && t.on === name && (t.is === undefined || t.is === detail)
    && (!t.needs || done[`${step.id}/${t.needs}`]));
  return task && taskKey(step, task);
}
