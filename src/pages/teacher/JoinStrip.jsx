// What to put on the board so students can join.
import { STUDENT_PASSWORD } from '../../lib/firebase.js';

export default function JoinStrip({ code }) {
  return (
    <section className="box join-strip">
      <div className="code large"><span>Join code</span><b>{code}</b></div>
      <p>On the board: <b>{location.host}</b><br />Student password: <b>{STUDENT_PASSWORD}</b></p>
    </section>
  );
}
