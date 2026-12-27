// The buttons floating over the scene. `show` lists which ones the step wants.
const CONTROLS = { clap: ClapButton, tone: ToneButton, freeze: FreezeButton, particles: ParticlesButton, speed: SpeedSlider };

export default function Controls({ show, live, actions }) {
  return (
    <div className="controls">
      {show.map((name) => {
        const Control = CONTROLS[name];
        return <Control key={name} live={live} act={actions[name]} />;
      })}
    </div>
  );
}

function ClapButton({ act }) {
  return <button className="btn act" onClick={act}>👏 Clap</button>;
}
function ToneButton({ live, act }) {
  return <button className="btn act" onClick={act}>{live.tone ? 'Stop tone' : '🔊 Play tone'}</button>;
}
function FreezeButton({ live, act }) {
  return <button className="btn" aria-pressed={live.frozen} onClick={act}>{live.frozen ? 'Unfreeze' : 'Freeze'}</button>;
}
function ParticlesButton({ live, act }) {
  return <button className="btn" aria-pressed={live.particles} onClick={act}>Air particles: {live.particles ? 'on' : 'off'}</button>;
}
function SpeedSlider({ live, act }) {
  return (
    <label className="speed">
      Slower <input type="range" min="0.2" max="1" step="0.05" value={live.speed} aria-label="Wave speed" onChange={(e) => act?.(+e.target.value)} /> Faster
    </label>
  );
}
