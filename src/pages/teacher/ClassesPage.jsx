// Every class the teacher has, and the button to make a new one.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState.jsx';
import LoadGate from '../../components/LoadGate.jsx';
import Page from '../../components/Page.jsx';
import StatTile from '../../components/StatTile.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { useTitle } from '../../hooks/useTitle.js';
import { loadClasses } from '../../lib/dashboard.js';
import { createClass } from '../../lib/firebase.js';
import ClassCard from './ClassCard.jsx';
import ClassModal from './ClassModal.jsx';

export default function ClassesPage() {
  const { me } = useAccount(), load = useLoad(() => loadClasses(me.uid));
  const [creating, setCreating] = useState(false);
  const [newest, setNewest] = useState(null);        // the class just made, to point it out
  useTitle('My classes');

  async function create(name, period) {
    const made = await createClass(me.uid, name, period);
    setNewest(made.id);
    await load.reload();
  }
  return (
    <Page wide>
      <LoadGate load={load}>{({ classes, students, loose }) => (
        <>
          <header className="dash-head">
            <div className="eyebrow">Teacher</div>
            <h1>My classes</h1>
            <Link className="btn" to="/teacher/class/all">All students</Link>
            <button className="btn yellow" onClick={() => setCreating(true)}>+ New class</button>
          </header>
          <section className="stats three">
            <StatTile value={classes.length} label={classes.length === 1 ? 'Class' : 'Classes'} color="violet" />
            <StatTile value={students} label={students === 1 ? 'Student' : 'Students'} />
            <StatTile value={loose} label="Not in a class yet" color={loose ? 'yellow' : ''} />
          </section>
          {classes.length ? <ClassList classes={classes} newest={newest} />
            : <div className="box"><EmptyState title="No classes yet" icon="👥">Make your first class. You’ll get a join code to give your students.</EmptyState></div>}
        </>
      )}</LoadGate>
      {creating && <ClassModal onSave={create} onClose={() => setCreating(false)} />}
    </Page>
  );
}

function ClassList({ classes, newest }) {
  return (
    <>
      <p className="how">Put <b>{location.host}</b> and the class’s join code on the board. New students choose <b>Join a class</b>.</p>
      <section className="classes">
        {classes.map((c, i) => <ClassCard key={c.id} theClass={c} number={i} isNew={c.id === newest} />)}
      </section>
    </>
  );
}
