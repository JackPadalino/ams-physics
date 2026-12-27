// Makes the teacher account, or changes its password if it already exists.
//
//   npm run teacher -- <username>              the real project (needs service-account.json in the main folder)
//   npm run teacher -- <username> --emulator   the local test accounts
//
// It asks for the password and doesn't show it, so the password never ends up in a file or in the command history.
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const stop = (message) => { console.error(message); process.exit(1); };
const emulator = process.argv.includes('--emulator');
const username = process.argv.slice(2).find((a) => !a.startsWith('--'))?.toLowerCase();
if (!/^[a-z0-9._-]+$/.test(username ?? '')) stop('Usage: npm run teacher -- <username>');

if (emulator) {
  process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9299';
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8280';
  process.env.GOOGLE_CLOUD_PROJECT = 'demo-ams-physics';
  initializeApp({ projectId: 'demo-ams-physics' });
} else {
  if (!existsSync('service-account.json')) stop('service-account.json isn’t in this folder yet. See "Accounts" in README.md.');
  const key = JSON.parse(readFileSync('service-account.json', 'utf8'));
  if (key.project_id !== 'ams-physics') stop(`That key is for the project "${key.project_id}", not ams-physics. Download one from ams-physics.`);
  initializeApp({ credential: cert(key), projectId: key.project_id });
}

const quiet = new Writable({ write: (_chunk, _encoding, next) => next() });      // what is typed isn't shown
const input = createInterface({ input: process.stdin, output: quiet, terminal: process.stdin.isTTY });
const lines = input[Symbol.asyncIterator]();
const ask = async (question) => { process.stdout.write(question); const { value = '' } = await lines.next(); process.stdout.write('\n'); return value; };
input.on('SIGINT', () => process.exit(1));
const password = await ask('Password (it won’t show as you type): ');
if (password.length < 6) stop('The password needs at least 6 characters. Nothing was changed.');
if (await ask('Type it again: ') !== password) stop('Those didn’t match. Nothing was changed.');
input.close();

const auth = getAuth(), db = getFirestore(), email = `${username}@amsbronx.org`;       // the app adds this ending when signing in
let user = await auth.getUserByEmail(email).catch((e) => { if (e.code === 'auth/user-not-found') return null; throw e; });
const existed = !!user;
if (user) await auth.updateUser(user.uid, { password });
else user = await auth.createUser({ email, password, displayName: 'AMS Teacher' });
await db.doc(`physicsUsers/${user.uid}`).set({ email, displayName: 'AMS Teacher', role: 'teacher', updatedAt: FieldValue.serverTimestamp() }, { merge: true });
console.log(`${existed ? 'Password changed for' : 'Made'} the teacher account "${username}".`);
const teachers = (await db.collection('physicsUsers').where('role', '==', 'teacher').get()).docs.map((d) => d.data().email.split('@')[0]);
console.log(`Teacher accounts: ${teachers.join(', ')}`);
process.exit(0);
