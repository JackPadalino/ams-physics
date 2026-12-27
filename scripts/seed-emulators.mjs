// Adds a test teacher and two test students to the local emulators (never the real project).
// Start the emulators first with `npm run emulators`, then `npm run seed`.
// Sign in as "teacher", "asmith2029" or "blee2029", with the password below.
const PASSWORD = 'test123';
const AUTH = 'http://127.0.0.1:9299/identitytoolkit.googleapis.com/v1';
const DOCS = 'http://127.0.0.1:8280/v1/projects/demo-ams-physics/databases/(default)/documents';
const post = async (url, body) => (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();

for (const [username, displayName, role] of [['teacher', 'Test Teacher', 'teacher'], ['asmith2029', 'Ava Smith', 'student'], ['blee2029', 'Ben Lee', 'student']]) {
  const who = { email: `${username}@amsbronx.org`, password: PASSWORD, returnSecureToken: true };
  let account = await post(`${AUTH}/accounts:signUp?key=demo-key`, who);
  if (!account.localId) account = await post(`${AUTH}/accounts:signInWithPassword?key=demo-key`, who);
  const res = await fetch(`${DOCS}/physicsUsers/${account.localId}`, {      // "Bearer owner" lets the emulator skip the rules
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: { email: { stringValue: who.email }, displayName: { stringValue: displayName }, role: { stringValue: role } } }),
  });
  if (!res.ok) throw new Error(await res.text());
  console.log(role.padEnd(8), username);
}
