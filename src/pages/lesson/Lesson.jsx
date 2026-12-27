// A lesson: the words and questions on the left, the scene on the right.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../../components/TopBar.jsx';
import { useRecord } from '../../hooks/useProgress.js';
import { lessonId } from '../../lib/lessons.js';
import { allWork, changeRecord } from '../../lib/progress.js';
import { taskDoneBy } from '../../lib/tasks.js';
import Finished from './Finished.jsx';
import LessonFoot, { FinishedFoot } from './LessonFoot.jsx';
import LessonHead from './LessonHead.jsx';
import PickClassModal from './PickClassModal.jsx';
import StepBody from './StepBody.jsx';
import Stage from './stage/Stage.jsx';

export default function Lesson({ unit, lesson, classId }) {
  const id = lessonId(unit, lesson), rec = useRecord(id), step = lesson.steps[rec.step];
  const number = unit.lessons.findIndex((l) => l.id === lesson.id) + 1;
  const [finished, setFinished] = useState(false);      // looking at the "Lesson complete" page
  const [visit, setVisit] = useState(0);                // goes up each time a step is opened, so its scene starts fresh
  const [picking, setPicking] = useState(false);        // a teacher choosing which class's lesson to edit
  const navigate = useNavigate(), body = useRef(null), heading = useRef(null);

  useEffect(() => {
    body.current.scrollTop = 0;
    heading.current.focus({ preventScroll: true });
  }, [visit, finished]);

  function goTo(i) {
    changeRecord(id, (r) => { r.step = i; r.reached = Math.max(r.reached, i); });
    setFinished(false);
    setVisit(visit + 1);
  }
  function finish() {
    changeRecord(id, (r) => { r.done = true; r.reached = lesson.steps.length - 1; });
    setFinished(true);
  }
  // Something happened in the scene: does it tick off a task?
  function happened(name, detail) {
    const task = taskDoneBy(step, allWork()[id].tasks, name, detail);
    if (task) changeRecord(id, (r) => { r.tasks[task] = true; });
  }
  const answer = (questionId, recipe) => changeRecord(id, (r) => recipe(r.answers[questionId] ??= {}));

  return (
    <div className={`lesson c-${lesson.color}`}>
      <TopBar crumbs={[{ label: unit.title, to: `/${unit.id}` }, { label: `Lesson ${number}` }]} />
      <div className={step.view === 'none' ? 'split solo' : 'split'}>
        <section className="panel">
          <LessonHead lesson={lesson} number={number} rec={rec} title={finished ? 'Lesson complete' : step.title} heading={heading} onGoTo={goTo}
            onEdit={() => classId ? navigate(`/teacher/class/${classId}/${id}/edit`) : setPicking(true)} />
          <div className="panel-body" ref={body}>
            {finished ? <Finished id={id} lesson={lesson} rec={rec} /> : <StepBody key={step.id} lesson={lesson} step={step} rec={rec} onAnswer={answer} />}
          </div>
          {finished ? <FinishedFoot unit={unit} onBack={() => goTo(lesson.steps.length - 1)} />
            : <LessonFoot step={step} rec={rec} isLast={rec.step === lesson.steps.length - 1} onBack={() => goTo(rec.step - 1)} onNext={() => goTo(rec.step + 1)} onFinish={finish} />}
        </section>
        <Stage step={step} visit={visit} onEvent={happened} />
      </div>
      {picking && <PickClassModal lessonId={id} onClose={() => setPicking(false)} />}
    </div>
  );
}
