// One unit and its lessons.
import { useParams } from 'react-router-dom';
import ExploreCard from '../../components/ExploreCard.jsx';
import Page from '../../components/Page.jsx';
import { useWork } from '../../hooks/useProgress.js';
import { useTitle } from '../../hooks/useTitle.js';
import { findUnit, lessonId } from '../../lib/lessons.js';
import HomePage from '../home/HomePage.jsx';
import LessonCard from './LessonCard.jsx';
import UnitHero from './UnitHero.jsx';

export default function UnitPage() {
  const unit = findUnit(useParams().unitId);
  return unit ? <Unit unit={unit} /> : <HomePage />;
}

function Unit({ unit }) {
  const work = useWork();
  const next = unit.lessons.find((l) => !l.soon && !work[lessonId(unit, l)]?.done);
  useTitle(unit.title);
  return (
    <Page crumbs={[{ label: unit.title }]}>
      <UnitHero unit={unit} next={next} />
      <section className="cards">
        {unit.lessons.map((lesson, i) => <LessonCard key={lesson.id} unit={unit} lesson={lesson} number={i + 1} isNext={lesson === next} />)}
      </section>
      <ExploreCard />
    </Page>
  );
}
