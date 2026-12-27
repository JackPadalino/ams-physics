// Makes the teacher account, or changes its password if it already exists.
//
//   npm run teacher -- <username>              the real project (needs service-account.json in the main folder)
//   npm run teacher -- <username> --emulator   the local test accounts
//
// It asks for the password and doesn't show it, so the password never ends up in a file or in the command history.
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { askPassword, connect, stop } from './connect.mjs';

const { username, email } = connect('teacher'), auth = getAuth(), db = getFirestore();
let user = await auth.getUserByEmail(email).catch((e) => { if (e.code === 'auth/user-not-found') return null; throw e; });
const existed = !!user;
if (user && (await db.doc(`users/${user.uid}`).get()).data()?.role === 'student') stop(`"${username}" is a student’s account, so it wasn’t changed. To change a student’s password: npm run password -- ${username}`);
const password = await askPassword();
if (user) await auth.updateUser(user.uid, { password });
else user = await auth.createUser({ email, password, displayName: 'AMS Teacher' });
await db.doc(`users/${user.uid}`).set({ email, displayName: 'AMS Teacher', role: 'teacher', updatedAt: FieldValue.serverTimestamp() }, { merge: true });
console.log(`${existed ? 'Password changed for' : 'Made'} the teacher account "${username}".`);
const teachers = (await db.collection('users').where('role', '==', 'teacher').get()).docs.map((d) => d.data().email.split('@')[0]);
console.log(`Teacher accounts: ${teachers.join(', ')}`);
process.exit(0);
