// Looks back at the guess a student made earlier in the lesson.
import Html from '../../components/Html.jsx';

export default function Recall({ lesson, recall, rec }) {
  const q = lesson.steps.find((s) => s.id === recall.step)?.questions.find((x) => x.id === recall.question);
  const pick = rec.answers[recall.question]?.pick;
  if (!q || pick === undefined) return null;       // the teacher may have taken that question out
  return (
    <div className="recall">
      <b>Your first guess</b>
      <p>“<Html html={q.choices[pick].text} />”</p>
      <p>{pick === recall.right ? recall.yes : recall.no}</p>
    </div>
  );
}
