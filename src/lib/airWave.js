// The maths and drawing for a tube of air with a sound going through it. Places along the tube go from 0 to 1.
export const LAMBDA = 0.4;  // wavelength, as a share of the tube's length
const K = 2 * Math.PI / LAMBDA;
const SQUEEZE = 0.62;       // how much closer together than normal the particles get
const MOVE = SQUEEZE / K;   // furthest a particle moves from its resting place
export const crowd = (x, phase) => -Math.cos(K * x - phase);   // +1 = middle of a compression, -1 = middle of a rarefaction
export const moved = (x, phase) => x + MOVE * Math.sin(K * x - phase);

// The same evenly scattered dots every time (one per little cell, nudged at random).
export function dots(cols, rows, seed = 7) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [];
  for (let i = -3; i < cols + 3; i++) for (let j = 0; j < rows; j++) out.push([(i + 0.1 + 0.8 * rnd()) / cols, (j + 0.15 + 0.7 * rnd()) / rows]);
  return out;
}
const PARTICLES = dots(84, 13);

// What the air is like at one place: { text, color }
export function readingAt(x, phase) {
  const c = crowd(x, phase);
  if (c > 0.4) return { text: 'Compression: squeezed together', color: '#ffd23f' };
  if (c < -0.4) return { text: 'Rarefaction: spread apart', color: '#8fd0ff' };
  return { text: 'In between', color: '#ffffff' };
}

// One picture: the tube on top, the graph of how crowded the air is below, and the marker through both.
export function drawTube(g, { W, H }, { phase, marker }) {
  g.clearRect(0, 0, W, H);
  const tubeH = H * 0.46, top = H * 0.56, gh = H - top - 14, mid = top + gh / 2;
  // the tube
  g.fillStyle = '#0f1a30'; g.fillRect(0, 0, W, tubeH);
  const rad = Math.max(1.6, W / 380);
  g.fillStyle = '#c9d8f0';
  PARTICLES.forEach(([x, y], i) => {
    if (i === 640) return;
    g.beginPath(); g.arc(moved(x, phase) * W, 6 + y * (tubeH - 12), rad, 0, 7); g.fill();
  });
  const [fx, fy] = PARTICLES[640], hy = 6 + fy * (tubeH - 12);              // the followed dot, and the ring where it rests
  g.strokeStyle = '#ff9a5c'; g.lineWidth = 1.5; g.beginPath(); g.arc(fx * W, hy, rad * 3.4, 0, 7); g.stroke();
  g.fillStyle = '#ff6b35'; g.beginPath(); g.arc(moved(fx, phase) * W, hy, rad * 2.4, 0, 7); g.fill();
  // the graph
  g.font = '600 13px "Space Grotesk", sans-serif';
  g.strokeStyle = '#d9cba9'; g.lineWidth = 1.5; g.setLineDash([5, 5]);
  g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#5b3df5'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath();
  for (let px = 0; px <= W; px += 2) g[px ? 'lineTo' : 'moveTo'](px, mid - crowd(px / W, phase) * gh * 0.36);
  g.stroke();
  const label = (t, y) => { const w = g.measureText(t).width; g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(6, y - 12, w + 8, 17); g.fillStyle = '#554f6b'; g.fillText(t, 10, y + 1); };
  label('Squeezed together', top + 12); label('Normal', mid - 5); label('Spread apart', top + gh - 2);
  // the marker, through both
  const c = crowd(marker, phase), mx = marker * W, col = readingAt(marker, phase).color;
  g.strokeStyle = '#17132b'; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, tubeH); g.lineTo(mx, H); g.stroke();
  g.fillStyle = col; g.globalAlpha = 0.3; g.fillRect(mx - W * 0.04, 0, W * 0.08, tubeH); g.globalAlpha = 1;
  g.beginPath(); g.arc(mx, mid - c * gh * 0.36, 8, 0, 7); g.fill(); g.stroke();
}
