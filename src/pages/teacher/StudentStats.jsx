import StatTile from '../../components/StatTile.jsx';
import { dateAndTime } from '../../lib/format.js';
import { tally } from '../../lib/questions.js';

export default function StudentStats({ lesson, rec }) {
  const score = tally(lesson, rec);
  const place = !rec ? { value: 'Not yet', label: `Started ${lesson.title}` }
    : rec.done ? { value: 'Done', label: lesson.title }
    : { value: `${rec.reached + 1} / ${lesson.steps.length}`, label: `Step they’re on in ${lesson.title}` };
  return (
    <section className="stats">
      <StatTile {...place} color="violet" />
      <StatTile value={rec ? `${score.first} / ${score.marked}` : '–'} label="Right on the first try" color="yellow" />
      <StatTile value={rec ? `${score.wrote} / ${score.write}` : '–'} label="Written answers" />
      <StatTile value={rec ? dateAndTime(rec.at) : '–'} label="Last worked" long />
    </section>
  );
}
