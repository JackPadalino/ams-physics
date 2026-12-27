// Gives someone a new password, for when a student forgets theirs. Their work and classes stay as they are.
//
//   npm run password -- <username>              the real project (needs service-account.json in the main folder)
//   npm run password -- <username> --emulator   the local test accounts
import { getAuth } from 'firebase-admin/auth';
import { askPassword, connect, stop } from './connect.mjs';

const { username, email } = connect('password'), auth = getAuth();
const user = await auth.getUserByEmail(email).catch((e) => { if (e.code === 'auth/user-not-found') stop(`There’s no account called "${username}".`); throw e; });
await auth.updateUser(user.uid, { password: await askPassword() });
console.log(`Password changed for "${username}".`);
process.exit(0);
