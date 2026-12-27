// Everything to read and answer in one step.
import Html from '../../components/Html.jsx';
import { questionsDone } from '../../lib/tasks.js';
import Question from './questions/Question.jsx';
import Recall from './Recall.jsx';
import TryIt from './TryIt.jsx';

export default function StepBody({ lesson, step, rec, onAnswer }) {
  const answered = questionsDone(step, rec);
  return (
    <>
      <Html as="div" className="words-body" html={step.body} />
      {step.tasks && <TryIt step={step} rec={rec} />}
      {(step.questions ?? []).map((q, i) => (
        <Question key={q.id} q={q} a={rec.answers[q.id]} number={step.quiz ? i + 1 : null} onAnswer={(recipe) => onAnswer(q.id, recipe)} />
      ))}
      {step.recall && answered && <Recall lesson={lesson} recall={step.recall} rec={rec} />}
      {step.after && answered && <Html as="div" html={step.after} />}
    </>
  );
}
