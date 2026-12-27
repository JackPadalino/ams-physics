// The dark bar across the top. crumbs: [{ label, to? }], where the last one is this page.
import { Link } from 'react-router-dom';
import { useAccount } from '../hooks/useAccount.jsx';
import { useSaveStatus } from '../hooks/useProgress.js';
import { initials } from '../lib/format.js';
import Pill from './Pill.jsx';

const STATUS = { saving: 'Saving…', saved: 'Saved', offline: 'Not saved yet. Check your internet.' };

export default function TopBar({ crumbs = [] }) {
  return (
    <header className="topbar">
      <Link className="brand" to="/"><span className="logo">~</span> AMS Physics</Link>
      <nav className="crumbs" aria-label="Breadcrumb">
        {crumbs.map(({ label, to }, i) => (
          <span key={label} className={i === crumbs.length - 1 ? 'here' : undefined}>{to ? <Link to={to}>{label}</Link> : label}</span>
        ))}
      </nav>
      <WhoIsHere />
    </header>
  );
}

function WhoIsHere() {
  const { me, isTeacher, signOut } = useAccount();
  const status = useSaveStatus();
  return (
    <div className="who">
      <span className="status" role="status">{STATUS[status]}</span>
      {isTeacher && <>
        <Link className="to-lessons" to="/">Lessons</Link>
        <Link to="/teacher">My classes</Link>
        <Pill kind="teacher">Teacher</Pill>
        <span className="avatar" aria-hidden="true">{initials(me.displayName)}</span>
      </>}
      <span className="name">{me.displayName}</span>
      <button onClick={signOut}>Sign out</button>
    </div>
  );
}
