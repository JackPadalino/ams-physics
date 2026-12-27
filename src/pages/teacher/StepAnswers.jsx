// A student's answers in one step.
import Html from '../../components/Html.jsx';
import AnswerReview from './AnswerReview.jsx';

export default function StepAnswers({ step, number, answers }) {
  return (
    <section className="box sheet" id={`step-${step.id}`}>
      <h2>{number}. {step.title}</h2>
      {step.questions.map((q) => (
        <div className="given" key={q.id}>
          <Html as="b" html={q.prompt} />
          <AnswerReview q={q} a={answers[q.id]} />
        </div>
      ))}
    </section>
  );
}
