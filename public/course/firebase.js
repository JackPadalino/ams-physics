// Connects to Firebase: accounts (Auth) and saved work (Firestore).
// On your own computer (localhost) this uses the local emulators, so testing never touches real accounts or work.
// The settings below only name the project. They aren't secret: firestore.rules is what protects the data.
import { initializeApp } from '../vendor/firebase/firebase-app.js';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, signOut } from '../vendor/firebase/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, collection, setDoc, deleteDoc, serverTimestamp } from '../vendor/firebase/firebase-firestore-lite.js';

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
  const snap = await getDoc(doc(db, 'physicsUsers', uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
}
export const getEveryone = async () => (await getDocs(collection(db, 'physicsUsers'))).docs.map((d) => ({ uid: d.id, ...d.data() }));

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
