// A tube of air with a sound going through it, and the graph of how crowded the air is.
//   mountTube(box, onEvent)  the moving version, with a marker to slide. Returns { freeze(on), destroy() }
//   stripSVG(), wavePointsSVG()  still pictures for questions
const LAM = 0.4;            // wavelength, as a share of the tube's length
const K = 2 * Math.PI / LAM;
const SQUEEZE = 0.62;       // how much closer together than normal the particles get
const MOVE = SQUEEZE / K;   // furthest a particle moves from its resting place
const crowd = (x, phase) => -Math.cos(K * x - phase);   // +1 = middle of a compression, -1 = middle of a rarefaction
const moved = (x, phase) => x + MOVE * Math.sin(K * x - phase);

// The same evenly scattered dots every time (one per little cell, nudged at random).
function dots(cols, rows, seed = 7) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [];
  for (let i = -3; i < cols + 3; i++) for (let j = 0; j < rows; j++) out.push([(i + 0.1 + 0.8 * rnd()) / cols, (j + 0.15 + 0.7 * rnd()) / rows]);
  return out;
}

export function mountTube(box, onEvent) {
  box.innerHTML = `<div class="tube">
      <canvas role="img" aria-label="A tube of air particles with a sound wave moving through it, above a graph of how crowded they are"></canvas>
      <label class="tube-slider"><span>Marker</span><input type="range" min="0" max="1" step="0.002" value="0.08"></label>
      <div class="tube-read" aria-live="polite"></div>
    </div>`;
  const canvas = box.querySelector('canvas'), slider = box.querySelector('input'), read = box.querySelector('.tube-read');
  const g = canvas.getContext('2d'), P = dots(84, 13);
  let phase = 0.6, frozen = false, last = performance.now(), raf = 0, W = 0, H = 0, readNow = '';
  const size = () => {
    const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio, 2);
    W = r.width; H = r.height;
    canvas.width = W * k; canvas.height = H * k;
    g.setTransform(k, 0, 0, k, 0, 0);
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const at = () => crowd(+slider.value, phase);
  const report = () => { const c = at(); if (c > 0.75) onEvent('probe', 'high'); else if (c < -0.75) onEvent('probe', 'low'); };
  slider.addEventListener('input', report);
  let dragging = false;
  const toMarker = (e) => { slider.value = (e.clientX - canvas.getBoundingClientRect().left) / W; report(); };
  canvas.addEventListener('pointerdown', (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); toMarker(e); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) toMarker(e); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { dragging = false; });

  function draw(now) {
    raf = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!frozen) phase += dt * 1.9;
    if (!W) return;
    g.clearRect(0, 0, W, H);
    const tubeH = H * 0.46, top = H * 0.56, gh = H - top - 14, mid = top + gh / 2;
    // the tube
    g.fillStyle = '#0f1a30'; g.fillRect(0, 0, W, tubeH);
    const rad = Math.max(1.6, W / 380);
    g.fillStyle = '#c9d8f0';
    P.forEach(([x, y], i) => {
      if (i === 640) return;
      g.beginPath(); g.arc(moved(x, phase) * W, 6 + y * (tubeH - 12), rad, 0, 7); g.fill();
    });
    const [fx, fy] = P[640], hy = 6 + fy * (tubeH - 12);              // the followed dot, and the ring where it rests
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
    const c = at(), mx = +slider.value * W, col = c > 0.4 ? '#ffd23f' : c < -0.4 ? '#8fd0ff' : '#ffffff';
    g.strokeStyle = '#17132b'; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, tubeH); g.lineTo(mx, H); g.stroke();
    g.fillStyle = col; g.globalAlpha = 0.3; g.fillRect(mx - W * 0.04, 0, W * 0.08, tubeH); g.globalAlpha = 1;
    g.beginPath(); g.arc(mx, mid - c * gh * 0.36, 8, 0, 7); g.fill(); g.stroke();
    const text = c > 0.4 ? 'Compression: squeezed together' : c < -0.4 ? 'Rarefaction: spread apart' : 'In between';
    if (text !== readNow) { readNow = text; read.textContent = text; read.style.background = col; }
  }
  raf = requestAnimationFrame(draw);
  return {
    freeze(on) { frozen = on; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); box.innerHTML = ''; },
  };
}

// Quiz picture: A and C on compressions, B on the rarefaction between them.
export function stripSVG() {
  const W = 600, H = 96, ph = K * 0.25 - Math.PI;         // compressions at 0.25 and 0.65, rarefaction at 0.45
  const c = dots(60, 9, 11).map(([x, y]) => `<circle cx="${(moved(x, ph) * W).toFixed(1)}" cy="${(6 + y * (H - 12)).toFixed(1)}" r="2.2"/>`).join('');
  const tag = (x, t) => `<path d="M${x * W} ${H + 6}v10" stroke="#17132b" stroke-width="2"/><text x="${x * W}" y="${H + 34}" text-anchor="middle">${t}</text>`;
  return `<svg class="fig" viewBox="0 0 ${W} ${H + 40}" role="img" aria-label="A strip of air particles with spots marked A, B and C"><svg width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#0f1a30"/><g fill="#c9d8f0">${c}</g></svg>${tag(0.25, 'A')}${tag(0.45, 'B')}${tag(0.65, 'C')}</svg>`;
}
// The graph with three marked points: A high, B at normal, C low.
export function wavePointsSVG() {
  const y = (x) => 75 - 48 * Math.sin((x - 60) / 600 * 2 * Math.PI * 1.25);
  let d = '';
  for (let x = 0; x <= 600; x += 5) d += `${d ? 'L' : 'M'}${x} ${y(x).toFixed(1)}`;
  const dot = (x, t, dy) => `<circle cx="${x}" cy="${y(x).toFixed(1)}" r="7" fill="#ffd23f" stroke="#17132b" stroke-width="2"/><text x="${x + 12}" y="${(y(x) + dy).toFixed(1)}">${t}</text>`;
  return `<svg class="fig" viewBox="0 0 600 150" role="img" aria-label="A graph of a sound wave. Point A is at the top of the line, B is on the dashed middle line, and C is at the bottom.">
    <path d="M0 75H600" stroke="#b9a97f" stroke-width="2" stroke-dasharray="6 6"/><path d="${d}" fill="none" stroke="#5b3df5" stroke-width="4"/>${dot(180, 'A', -8)}${dot(300, 'B', -8)}${dot(420, 'C', 20)}</svg>`;
}
