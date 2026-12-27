// Who is signed in. AccountProvider wraps the whole app; any component can call useAccount() to get:
//   status     'loading' | 'signedOut' | 'unfinished' (no profile yet) | 'failed' | 'ready'
//   me         { uid, displayName, role }
//   isTeacher  teachers can open every step, and pasting works for them
//   classes    the classes a student has joined, the newest first
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createAccount, getMyClasses, getProfile, joinClass, leaveAccount, watchUser } from '../lib/firebase.js';
import { flush, loadFor } from '../lib/progress.js';

const AccountContext = createContext(null);
export const useAccount = () => useContext(AccountContext);

async function loadAccount(user) {
  if (!user) return { status: 'signedOut' };
  try {
    const me = await getProfile(user.uid);
    if (!me) return { status: 'unfinished' };
    const [classes] = await Promise.all([me.role === 'student' ? getMyClasses(user.uid) : [], loadFor(user.uid)]);
    return { status: 'ready', me, classes };
  } catch (err) {
    console.warn(err);
    return { status: 'failed' };
  }
}

export function AccountProvider({ children }) {
  const [account, setAccount] = useState({ status: 'loading' });
  const registering = useRef(false);     // while a new account is being made
  const turn = useRef(0);                // so a slow answer about the last person never replaces a newer one

  const enter = async (user) => {
    const mine = ++turn.current, next = await loadAccount(user);
    if (mine === turn.current) setAccount(next);
  };
  useEffect(() => watchUser((user) => { if (!registering.current) enter(user); }), []);

  const isTeacher = account.me?.role === 'teacher';
  useEffect(() => { document.documentElement.dataset.paste = isTeacher ? 'allowed' : ''; }, [isTeacher]);      // see public/clipboard.js

  const value = useMemo(() => {
    async function refreshClasses() {
      const classes = await getMyClasses(account.me.uid);
      setAccount((now) => ({ ...now, classes }));
      return classes;
    }
    return {
      ...account, isTeacher, refreshClasses,
      // A new student makes their account and joins a class in one go
      async register(details) {
        registering.current = true;      // Firebase signs them in partway through: wait until the whole account is ready
        try {
          const user = await createAccount(details);
          location.hash = '#/';
          await enter(user);
        } finally { registering.current = false; }
      },
      // A student who already has an account joins another class. False if no class has that code.
      async joinAnother(code) {
        if (!await joinClass(account.me.uid, code)) return false;
        await refreshClasses();
        return true;
      },
      async signOut() {
        if (account.me && !(await flush()) && !confirm('Some of your work hasn’t been saved to your account yet. It will wait on this computer. Sign out anyway?')) return;
        await leaveAccount();
        location.assign('./');           // a fresh page, so the next person sees nothing of theirs
      },
    };
  }, [account, isTeacher]);

  return <AccountContext value={value}>{children}</AccountContext>;
}
