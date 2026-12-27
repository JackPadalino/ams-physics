// Connects to Firebase: accounts (Auth) and saved work (Firestore).
// On your own computer (localhost) this uses the local emulators, so testing never touches real accounts or work.
// The settings below only name the project. They aren't secret: firestore.rules is what protects the data.
import { initializeApp } from '../vendor/firebase/firebase-app.js';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, signOut } from '../vendor/firebase/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, writeBatch, query, where, serverTimestamp } from '../vendor/firebase/firebase-firestore-lite.js';

const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const app = initializeApp(LOCAL ? { apiKey: 'demo-key', projectId: 'demo-ams-physics' } : {
  apiKey: 'AIzaSyAtUi4ZCIf_l51sykkLl_UBLMtHY-Z2BmA',
  authDomain: 'ams-physics.firebaseapp.com',
  projectId: 'ams-physics',
  appId: '1:383649098938:web:eab07afd7539449466e683',
});
const auth = getAuth(app), db = getFirestore(app);
if (LOCAL) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9299', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8280);
}

// ---------- accounts ----------
const EMAIL_DOMAIN = 'amsbronx.org';            // students type just the part of their school email before the @
export const watchUser = (fn) => onAuthStateChanged(auth, fn);
export function signIn(username, password) {
  const name = username.trim().toLowerCase();
  return signInWithEmailAndPassword(auth, name.includes('@') ? name : `${name}@${EMAIL_DOMAIN}`, password);
}
export const leaveAccount = () => signOut(auth);
export async function getProfile(uid) {         // { displayName, role } or null if this account isn't set up for physics
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
}
export const getEveryone = async () => (await getDocs(collection(db, 'users'))).docs.map((d) => ({ uid: d.id, ...d.data() }));

// ---------- classes ----------
//   classes/{id}              { name, period, code, teacherId, createdAt }
//   joinCodes/{code}          { classId }
//   classMembers/{id_uid}     { classId, uid, code, joinedAt }
const listOf = async (q) => (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
const LETTERS = 'BCDFGHJKMNPQRSTVWXYZ23456789';     // no vowels (so no accidental words) and nothing easy to mix up, like 0 and O
export const CODE_LENGTH = 6;
function newCode() {
  let code = '';
  while (code.length < CODE_LENGTH) { const [n] = crypto.getRandomValues(new Uint8Array(1)); if (n < 252) code += LETTERS[n % 28]; }
  return code;
}
export async function createClass(teacherId, name, period) {
  for (let tries = 0; ; tries++) {
    const code = newCode(), at = doc(collection(db, 'classes')), batch = writeBatch(db);
    batch.set(at, { name, period, code, teacherId, createdAt: serverTimestamp() });
    batch.set(doc(db, 'joinCodes', code), { classId: at.id });
    try { await batch.commit(); return { id: at.id, name, period, code }; }
    catch (e) { if (e.code !== 'permission-denied' || tries === 3) throw e; }      // that code was taken: try another
  }
}
export const renameClass = (id, name, period) => updateDoc(doc(db, 'classes', id), { name, period });
export async function deleteClass({ id, code }) {   // students' accounts and work are kept
  const members = await getMembers(id);
  while (members.length) {
    const batch = writeBatch(db);
    for (const m of members.splice(0, 9)) batch.delete(doc(db, 'classMembers', m.id));      // few at a time: the rules look things up for each one
    await batch.commit();
  }
  const batch = writeBatch(db);
  batch.delete(doc(db, 'joinCodes', code));
  batch.delete(doc(db, 'classes', id));
  await batch.commit();
}
export const getClasses = (teacherId) => listOf(query(collection(db, 'classes'), where('teacherId', '==', teacherId)));
export const getMembers = (classId) => listOf(classId ? query(collection(db, 'classMembers'), where('classId', '==', classId)) : collection(db, 'classMembers'));
export const removeMember = (classId, uid) => deleteDoc(doc(db, 'classMembers', `${classId}_${uid}`));

export async function getMyClasses(uid) {       // the classes a student is in
  const mine = await listOf(query(collection(db, 'classMembers'), where('uid', '==', uid)));
  const found = await Promise.all(mine.map((m) => getDoc(doc(db, 'classes', m.classId)).catch(() => null)));
  return found.filter((d) => d?.exists()).map((d) => ({ id: d.id, ...d.data() }));
}
export async function joinClass(uid, code) {    // true, or false if no class has that code
  const found = await getDoc(doc(db, 'joinCodes', code));
  if (!found.exists()) return false;
  const { classId } = found.data();
  await setDoc(doc(db, 'classMembers', `${classId}_${uid}`), { classId, uid, code, joinedAt: serverTimestamp() });
  return true;
}

// ---------- saved work: physicsWork/{uid}/lessons/{unit~lesson} ----------
const workDoc = (uid, id) => doc(db, 'physicsWork', uid, 'lessons', id.replace('/', '~'));
export async function getWork(uid) {            // { 'sound/what-is-sound': record, ... }
  const snap = await getDocs(collection(db, 'physicsWork', uid, 'lessons'));
  return Object.fromEntries(snap.docs.map((d) => [d.data().lesson, d.data()]));
}
export function putWork(uid, id, { step, reached, tasks, answers, done, at }) {
  const clean = JSON.parse(JSON.stringify({ step, reached, tasks, answers, done, at }));     // no gaps in lists: Firestore refuses them
  return setDoc(workDoc(uid, id), { ...clean, lesson: id, updatedAt: serverTimestamp() });
}
export const deleteWork = (uid, id) => deleteDoc(workDoc(uid, id));
