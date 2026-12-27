// One step's scene: sets up the simulator, or shows the tube of air instead, and has the buttons for it.
import { useEffect, useState } from 'react';
import Controls from './Controls.jsx';
import Tube from './Tube.jsx';

export default function Scene({ step, sim, onEvent }) {
  const { view = 'sim', scene = {}, controls = [] } = step;
  const [live, setLive] = useState({ frozen: false, tone: false, particles: !!scene.particles, speed: scene.speed ?? 0.6 });
  const change = (part) => setLive((now) => ({ ...now, ...part }));

  useEffect(() => {
    if (!sim) return;
    sim.sleep(view !== 'sim');
    sim.set(view === 'sim' ? { clear: true, probe: false, speed: 0.6, ...scene } : { clear: true });
  }, [sim]);

  const actions = {
    clap() {
      change({ frozen: false });
      sim.clap();
    },
    tone() {
      const tone = !live.tone;
      change({ tone, frozen: false });
      sim.tone(tone);
      onEvent('tone', tone);
    },
    freeze() {
      const frozen = !live.frozen;
      change({ frozen });
      if (view === 'sim') sim.set({ paused: frozen });
      if (frozen) onEvent('freeze');
    },
    particles() {
      const particles = !live.particles;
      change({ particles });
      sim.set({ particles });
      onEvent('particles', particles);
    },
    speed(speed) {
      change({ speed });
      sim.set({ speed });
    },
  };
  return (
    <>
      {view === 'tube' && <Tube frozen={live.frozen} onEvent={onEvent} />}
      <Controls show={controls} live={live} actions={sim || view === 'tube' ? actions : {}} />
    </>
  );
}
