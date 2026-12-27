// A new student makes their account with the join code, their name and their school email.
import { FormProblem } from '../../lib/FormProblem.js';
import { useAccount } from '../../hooks/useAccount.jsx';
import { CODE_LENGTH, cleanCode, isSchoolEmail } from '../../lib/firebase.js';
import AccountForm, { accountProblem } from './AccountForm.jsx';

const tidy = (box) => box.value.trim().replace(/\s+/g, ' ');

export default function JoinForm() {
  const { register } = useAccount();

  async function send(boxes) {
    const code = cleanCode(boxes.code.value);
    if (code.length !== CODE_LENGTH) throw new FormProblem(`Join codes have ${CODE_LENGTH} letters and numbers. Check yours and try again.`, 'code');
    if (!isSchoolEmail(boxes.email.value)) throw new FormProblem('Use your school email. It ends in @amsbronx.org.', 'email');
    try {
      await register({ displayName: `${tidy(boxes.first)} ${tidy(boxes.last)}`, schoolEmail: boxes.email.value, code });
    } catch (err) {
      console.warn(err);
      if (err.code === 'no-class') throw new FormProblem('No class has that code. Check it with your teacher.', 'code');
      if (err.code === 'auth/email-already-in-use') throw new FormProblem('That email has already joined. Sign in instead, or tell your teacher if it wasn’t you.', 'email');
      throw new FormProblem(accountProblem(err, 'Couldn’t join just now. Check your internet and try again.'));
    }
  }
  return (
    <>
      <p>Your teacher will give you the join code.</p>
      <AccountForm submit="Join" waiting="Joining…" onSend={send}>
        <label>Join code<input name="code" className="codebox" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck="false" /></label>
        <div className="pair">
          <label>First name<input name="first" maxLength={29} autoComplete="given-name" /></label>
          <label>Last name<input name="last" maxLength={29} autoComplete="family-name" /></label>
        </div>
        <label>School email<input name="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" /></label>
      </AccountForm>
    </>
  );
}
