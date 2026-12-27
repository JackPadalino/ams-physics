// Signed in, but the account was never finished (joining was cut off partway).
import { useAccount } from '../../hooks/useAccount.jsx';
import { useTitle } from '../../hooks/useTitle.js';
import LoginCard from './LoginCard.jsx';

export default function UnfinishedAccount() {
  const { signOut } = useAccount();
  useTitle('Sign in');
  return (
    <LoginCard title="AMS Physics">
      <p>This account isn’t finished yet. Sign out, choose Join a class, and fill it in again.</p>
      <button className="btn" onClick={signOut}>Sign out</button>
    </LoginCard>
  );
}
