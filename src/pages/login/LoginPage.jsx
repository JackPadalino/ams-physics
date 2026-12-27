// Signing in, or a new student joining with the code on the board.
import { useState } from 'react';
import { useTitle } from '../../hooks/useTitle.js';
import JoinForm from './JoinForm.jsx';
import LoginCard from './LoginCard.jsx';
import SignInForm from './SignInForm.jsx';

export default function LoginPage() {
  const [joining, setJoining] = useState(false);
  useTitle(joining ? 'Join a class' : 'Sign in');
  return (
    <LoginCard title={joining ? 'Join your class' : 'AMS Physics'}>
      {joining ? <JoinForm /> : <SignInForm />}
      <p className="swap">
        {joining ? 'Already joined?' : 'New here?'}{' '}
        <button type="button" className="linkish" onClick={() => setJoining(!joining)}>{joining ? 'Sign in' : 'Join a class'}</button>
      </p>
    </LoginCard>
  );
}
