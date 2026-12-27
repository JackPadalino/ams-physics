// The list of things to do in the scene. They tick themselves off.
import Html from '../../components/Html.jsx';
import { isTaskDone } from '../../lib/tasks.js';

export default function TryIt({ step, rec }) {
  return (
    <div className="todo">
      <h2>Try it</h2>
      <ol>
        {step.tasks.map((task) => {
          const done = isTaskDone(step, rec, task);
          return (
            <li key={task.id} className={done ? 'ok' : ''}>
              <span className="tick" aria-hidden="true">{done && '✓'}</span>
              <span><Html html={task.text} />{done && <span className="sr"> (done)</span>}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
