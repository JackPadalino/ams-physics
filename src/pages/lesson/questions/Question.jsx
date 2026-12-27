// One question of any kind. `a` is the saved answer. onAnswer(recipe) changes it, using the rules in lib/questions.js.
import Html from '../../../components/Html.jsx';
import ChoiceQuestion from './ChoiceQuestion.jsx';
import DragQuestion from './DragQuestion.jsx';
import FillQuestion from './FillQuestion.jsx';
import { GraphFigure, StripFigure } from './Figures.jsx';
import WriteQuestion from './WriteQuestion.jsx';

const KINDS = { choice: ChoiceQuestion, write: WriteQuestion, fill: FillQuestion, drag: DragQuestion };
const FIGURES = { strip: StripFigure, points: GraphFigure };

export default function Question({ q, a = {}, number, onAnswer }) {
  const Kind = KINDS[q.type ?? 'choice'], Figure = FIGURES[q.figure];
  return (
    <fieldset className="question">
      <legend>{number && `${number}. `}<Html html={q.prompt} /></legend>
      {Figure && <Figure />}
      <Kind q={q} a={a} onAnswer={onAnswer} />
    </fieldset>
  );
}
