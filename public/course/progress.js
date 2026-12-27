// What the signed-in person has done, saved to their account about a second after each change.
// Until a change is safely saved, a copy waits in this browser, so closing the tab or losing the internet loses nothing.
import { getWork, putWork, deleteWork } from './firebase.js';

let uid = null, all = {}, onStatus = () => {};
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
  uid = user; all = saved;
  for (const [id, rec] of Object.entries(waiting())) {
    if (rec.at > (all[id]?.at ?? 0)) { all[id] = rec; send(id); } else setWaiting(id, null);
  }
}
export const watchStatus = (fn) => { onStatus = fn; };     // fn('saving' | 'saved' | 'offline')

// One lesson's record: { step (open now), reached (furthest step), order (the steps' ids), tasks, answers, done, at (when it last changed) }
export const record = (id) => (all[id] ??= { step: 0, reached: 0, tasks: {}, answers: {}, done: false });
export const started = (id) => !!all[id] && (all[id].reached > 0 || Object.keys(all[id].tasks).length > 0);
export const isDone = (id) => !!all[id]?.done;

export function save(id) {
  all[id].at = Date.now();
  setWaiting(id, all[id]);
  onStatus('saving');
  clearTimeout(timers[id]);
  timers[id] = setTimeout(() => send(id), 1200);
}
async function send(id) {
  clearTimeout(timers[id]);
  if (busy[id]) { await busy[id]; if (!waiting()[id]) return true; }
  const rec = all[id], at = rec.at, who = uid;
  busy[id] = putWork(who, id, rec).then(() => true, (e) => { console.warn('Not saved yet:', e.code ?? e.message); return false; });
  const ok = await busy[id];
  delete busy[id];
  if (who !== uid) return ok;
  if (!ok) { onStatus('offline'); timers[id] = setTimeout(() => send(id), 8000); }
  else if (all[id]?.at === at) { setWaiting(id, null); onStatus('saved'); }
  return ok;
}
// Send everything that's still waiting. True if it all got there.
export async function flush() { return (await Promise.all(Object.keys(waiting()).map(send))).every(Boolean); }
export async function startOver(id) {
  clearTimeout(timers[id]);
  await busy[id];
  await deleteWork(uid, id);
  setWaiting(id, null);
  delete all[id];
}
addEventListener('online', () => { if (uid) flush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && uid) flush(); });
