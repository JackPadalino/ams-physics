// Shared by the teacher and password commands: connects to the project and asks for a password privately.
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { cert, initializeApp } from 'firebase-admin/app';

export const stop = (message) => { console.error(message); process.exit(1); };

// Reads "<username> [--emulator]" from the command and connects. Returns the username and its sign-in email.
export function connect(command) {
  const username = process.argv.slice(2).find((a) => !a.startsWith('--'))?.toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(username ?? '')) stop(`Usage: npm run ${command} -- <username>`);
  if (process.argv.includes('--emulator')) {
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
  return { username, email: `${username}@amsbronx.org` };       // the app adds this ending when signing in
}

export async function askPassword() {
  const quiet = new Writable({ write: (_chunk, _encoding, next) => next() });      // what is typed isn't shown
  const input = createInterface({ input: process.stdin, output: quiet, terminal: process.stdin.isTTY });
  const lines = input[Symbol.asyncIterator]();
  const ask = async (question) => { process.stdout.write(question); const { value = '' } = await lines.next(); process.stdout.write('\n'); return value; };
  input.on('SIGINT', () => process.exit(1));
  const password = await ask('Password (it won’t show as you type): ');
  if (password.length < 6) stop('The password needs at least 6 characters. Nothing was changed.');
  if (await ask('Type it again: ') !== password) stop('Those didn’t match. Nothing was changed.');
  input.close();
  return password;
}
