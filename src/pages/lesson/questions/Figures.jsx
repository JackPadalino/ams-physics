// The two still pictures that questions can use (q.figure).
import { LAMBDA, dots, moved } from '../../../lib/airWave.js';

const INK = '#17132b';

// 'strip': air with a wave in it. A and C are on compressions, B is on the rarefaction between them.
const W = 600, H = 96;
const PHASE = (2 * Math.PI / LAMBDA) * 0.25 - Math.PI;         // compressions at 0.25 and 0.65, rarefaction at 0.45
const STRIP = dots(60, 9, 11).map(([x, y]) => ({ cx: (moved(x, PHASE) * W).toFixed(1), cy: (6 + y * (H - 12)).toFixed(1) }));

export function StripFigure() {
  return (
    <svg className="fig" viewBox={`0 0 ${W} ${H + 40}`} role="img" aria-label="A strip of air particles with spots marked A, B and C">
      <svg width={W} height={H}>
        <rect width={W} height={H} fill="#0f1a30" />
        <g fill="#c9d8f0">{STRIP.map((dot, i) => <circle key={i} {...dot} r="2.2" />)}</g>
      </svg>
      {[[0.25, 'A'], [0.45, 'B'], [0.65, 'C']].map(([x, letter]) => (
        <g key={letter}>
          <path d={`M${x * W} ${H + 6}v10`} stroke={INK} strokeWidth="2" />
          <text x={x * W} y={H + 34} textAnchor="middle">{letter}</text>
        </g>
      ))}
    </svg>
  );
}

// 'points': the graph with three marked points. A is high, B is normal, C is low.
const height = (x) => 75 - 48 * Math.sin((x - 60) / 600 * 2 * Math.PI * 1.25);
const LINE = Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${i * 5} ${height(i * 5).toFixed(1)}`).join('');

export function GraphFigure() {
  return (
    <svg className="fig" viewBox="0 0 600 150" role="img" aria-label="A graph of a sound wave. Point A is at the top of the line, B is on the dashed middle line, and C is at the bottom.">
      <path d="M0 75H600" stroke="#b9a97f" strokeWidth="2" strokeDasharray="6 6" />
      <path d={LINE} fill="none" stroke="#5b3df5" strokeWidth="4" />
      {[[180, 'A', -8], [300, 'B', -8], [420, 'C', 20]].map(([x, letter, down]) => (
        <g key={letter}>
          <circle cx={x} cy={height(x)} r="7" fill="#ffd23f" stroke={INK} strokeWidth="2" />
          <text x={x + 12} y={height(x) + down}>{letter}</text>
        </g>
      ))}
    </svg>
  );
}
