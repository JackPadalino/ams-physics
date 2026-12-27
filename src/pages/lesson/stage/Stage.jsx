// The right side of a lesson. The simulator (public/explore.html) loads once, in a frame, and stays loaded from step
// to step. Scene sets it up for the step, and `visit` makes that start fresh each time a step is opened.
import { useEffect, useEffectEvent, useState } from 'react';
import Scene from './Scene.jsx';

export default function Stage({ step, visit, onEvent }) {
  const [sim, setSim] = useState(null);      // window.sim inside the frame, once it's ready
  const tell = useEffectEvent(onEvent);
  useEffect(() => {
    if (sim) sim.onEvent = (name, detail) => tell(name, detail);
  }, [sim]);

  return (
    <section className="stage" aria-label="Simulation">
      <div className="screen">
        <iframe title="Sound wave simulation" src="explore.html?embed=1" allow="autoplay" onLoad={(e) => setSim(e.currentTarget.contentWindow.sim ?? null)} />
        {!sim && <div className="loading">Loading the air…</div>}
      </div>
      <Scene key={`${step.id} ${visit}`} step={step} sim={sim} onEvent={onEvent} />
    </section>
  );
}
