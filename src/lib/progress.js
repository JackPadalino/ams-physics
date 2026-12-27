// What the signed-in person has done, saved to their account about a second after each change.
// Until a change is safely saved, a copy waits in this browser, so closing the tab or losing the internet loses nothing.
import { getWork, putWork, deleteWork } from './firebase.js';

let uid = null, all = {}, status = '';
const listeners = new Set();
const tell = () => { for (const fn of listeners) fn(); };
const setStatus = (now) => { status = now; tell(); };

// For the hooks in hooks/useProgress.js. A record is never changed in place: a changed one is a new object.
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const allWork = () => all;                  // { 'sound/what-is-sound': record, ... }
export const saveStatus = () => status;            // '' | 'saving' | 'saved' | 'offline'

const timers = {}, busy = {};
const waitKey = () => `ams-physics-waiting-${uid}`;
const waiting = () => { try { return JSON.parse(localStorage.getItem(waitKey())) || {}; } catch { return {}; } };
function setWaiting(id, rec) {
  const w = waiting();
  if (rec) w[id] = rec; else delete w[id];
  try { if (Object.keys(w).length) localStorage.setItem(waitKey(), JSON.stringify(w)); else localStorage.removeItem(waitKey()); } catch { /* private window */ }
}

export async function loadFor(user) {
  const saved = await getWork(user);
  uid = user; all = { ...saved };
  for (const [id, rec] of Object.entries(waiting())) {
    if (rec.at > (all[id]?.at ?? 0)) { all[id] = rec; send(id); } else setWaiting(id, null);
  }
  tell();
}

// One lesson's record: { step (open now), reached (furthest step), order (the steps' ids), tasks, answers, done, at (when it last changed) }
const blank = () => ({ step: 0, reached: 0, tasks: {}, answers: {}, done: false });
export const hasStarted = (rec) => !!rec && (rec.done || rec.reached > 0 || Object.keys(rec.tasks).length > 0);

// Changes a record and saves it. `recipe` gets a copy it can freely change: changeRecord(id, (rec) => { rec.step = 2; })
export function changeRecord(id, recipe) {
  const next = structuredClone(all[id] ?? blank());
  recipe(next);
  next.at = Date.now();
  all = { ...all, [id]: next };
  setWaiting(id, next);
  setStatus('saving');
  clearTimeout(timers[id]);
  timers[id] = setTimeout(() => send(id), 1200);
}
async function send(id) {
  clearTimeout(timers[id]);
  if (busy[id]) { await busy[id]; if (!waiting()[id]) return true; }
  const rec = all[id], who = uid;
  busy[id] = putWork(who, id, rec).then(() => true, (e) => { console.warn('Not saved yet:', e.code ?? e.message); return false; });
  const ok = await busy[id];
  delete busy[id];
  if (who !== uid) return ok;
  if (!ok) { setStatus('offline'); timers[id] = setTimeout(() => send(id), 8000); }
  else if (all[id] === rec) { setWaiting(id, null); setStatus('saved'); }
  return ok;
}
// Send everything that's still waiting. True if it all got there.
export async function flush() { return (await Promise.all(Object.keys(waiting()).map(send))).every(Boolean); }
export async function startOver(id) {
  clearTimeout(timers[id]);
  await busy[id];
  await deleteWork(uid, id);
  setWaiting(id, null);
  const { [id]: _, ...rest } = all;
  all = rest;
  tell();
}
addEventListener('online', () => { if (uid) flush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && uid) flush(); });
