// A lesson that isn't built yet. Only teachers can open it.
import { Link } from 'react-router-dom';
import Page from '../../components/Page.jsx';
import { useTitle } from '../../hooks/useTitle.js';

export default function ComingSoon({ unit, lesson }) {
  useTitle(lesson.title);
  return (
    <Page crumbs={[{ label: unit.title, to: `/${unit.id}` }, { label: lesson.title }]}>
      <h1 className="big">{lesson.title}</h1>
      <p className="lead">{lesson.description}</p>
      <p>This lesson hasn’t been built yet, so there are no steps or questions to open. Students see it as “Coming soon”. You can already show its ideas with the simulator.</p>
      <p><a className="btn primary" href="explore.html">Open the simulator</a> <Link className="btn" to={`/${unit.id}`}>Back to the unit</Link></p>
    </Page>
  );
}
