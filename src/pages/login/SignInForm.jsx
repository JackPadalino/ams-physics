import { FormProblem } from '../../lib/FormProblem.js';
import { signIn } from '../../lib/firebase.js';
import AccountForm, { accountProblem } from './AccountForm.jsx';

export default function SignInForm() {
  async function send({ email, password }) {
    try {
      await signIn(email.value, password.value);
    } catch (err) {
      throw new FormProblem(accountProblem(err, 'That email and password don’t match. Check them and try again.'));
    }
  }
  return (
    <>
      <p>Sign in with your school email and the password from your teacher.</p>
      <AccountForm submit="Sign in" waiting="Signing in…" onSend={send}>
        <label>School email<input name="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck="false" /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" /></label>
      </AccountForm>
    </>
  );
}
