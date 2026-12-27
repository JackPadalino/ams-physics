// A tube of air with a sound going through it, above the graph of how crowded the air is, with a marker to slide.
// The drawing itself is in lib/airWave.js.
import { useEffect, useRef, useState } from 'react';
import { crowd, drawTube, readingAt } from '../../../lib/airWave.js';

export default function Tube({ frozen, onEvent }) {
  const canvas = useRef(null), dragging = useRef(false);
  const [marker, setMarker] = useState(0.08);
  const [reading, setReading] = useState(null);           // { text, color }
  const latest = useRef({ phase: 0.6 });                  // what the drawing loop reads
  useEffect(() => { Object.assign(latest.current, { marker, frozen }); }, [marker, frozen]);

  useEffect(() => {
    const el = canvas.current, g = el.getContext('2d'), size = { W: 0, H: 0 };
    const watcher = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect(), sharp = Math.min(devicePixelRatio, 2);
      Object.assign(size, { W: width, H: height });
      el.width = width * sharp;
      el.height = height * sharp;
      g.setTransform(sharp, 0, 0, sharp, 0, 0);
    });
    watcher.observe(el);
    let last = performance.now(), frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      const state = latest.current, seconds = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!state.frozen) state.phase += seconds * 1.9;
      if (!size.W) return;
      drawTube(g, size, state);
      const next = readingAt(state.marker, state.phase);
      setReading((was) => was?.text === next.text ? was : next);
    });
    return () => { cancelAnimationFrame(frame); watcher.disconnect(); };
  }, []);

  function moveMarker(x) {
    const at = Math.min(Math.max(x, 0), 1), c = crowd(at, latest.current.phase);
    setMarker(at);
    if (c > 0.75) onEvent('probe', 'high'); else if (c < -0.75) onEvent('probe', 'low');
  }
  const toPointer = (e) => { const r = canvas.current.getBoundingClientRect(); moveMarker((e.clientX - r.left) / r.width); };
  const letGo = () => { dragging.current = false; };

  return (
    <div className="tube-box">
      <div className="tube">
        <canvas ref={canvas} role="img" aria-label="A tube of air particles with a sound wave moving through it, above a graph of how crowded they are"
          onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); toPointer(e); }}
          onPointerMove={(e) => { if (dragging.current) toPointer(e); }} onPointerUp={letGo} onPointerCancel={letGo} />
        <label className="tube-slider"><span>Marker</span><input type="range" min="0" max="1" step="0.002" value={marker} onChange={(e) => moveMarker(+e.target.value)} /></label>
        <div className="tube-read" aria-live="polite" style={{ background: reading?.color }}>{reading?.text}</div>
      </div>
    </div>
  );
}
