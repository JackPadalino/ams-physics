// Every unit, and for students the box to join a class.
import ExploreCard from '../../components/ExploreCard.jsx';
import Page from '../../components/Page.jsx';
import { useAccount } from '../../hooks/useAccount.jsx';
import { useTitle } from '../../hooks/useTitle.js';
import { units } from '../../lib/lessons.js';
import JoinBox from './JoinBox.jsx';
import UnitCard from './UnitCard.jsx';

export default function HomePage() {
  const { isTeacher } = useAccount();
  useTitle();
  return (
    <Page>
      <h1 className="big">Physics you can see</h1>
      <p className="lead">Try something, watch what happens, and work out why.</p>
      {!isTeacher && <JoinBox />}
      <section className="cards">{units.map((unit) => <UnitCard key={unit.id} unit={unit} />)}</section>
      <ExploreCard />
    </Page>
  );
}
