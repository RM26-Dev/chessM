// Effets visuels : particules, secousse, clics, scènes de début et de fin
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const off = c => calm() || document.body.classList.contains(c);
const SHAPE = {
  fete: ['rect', 'dot', 'star'], bonbon: ['dot', 'heart'], neon: ['bolt', 'line'], glace: ['flake', 'dot'], ombres: ['leaf', 'star'], carte: ['leaf', 'rect'], faience: ['star', 'dot'], blocs: ['rect', 'dot', 'tri'], club: ['rect'],
  recif: ['bubble', 'dot'], orbite: ['star', 'line'], jungle: ['leaf', 'dot'], arcade: ['px'], manoir: ['bat', 'star'], bulles: ['star', 'tri', 'dot'], estampe: ['leaf'], craie: ['line', 'star', 'px'], palace: ['tri', 'rect', 'star']
};
const DRAW = {
  rect: (x, s) => x.fillRect(-s / 2, -s / 4, s, s / 2), dot: (x, s) => { x.beginPath(); x.arc(0, 0, s / 2.4, 0, 7); x.fill(); }, line: (x, s) => x.fillRect(-s, -1.2, s * 2, 2.4),
  tri: (x, s) => { x.beginPath(); x.moveTo(0, -s / 1.6); x.lineTo(s / 1.6, s / 2); x.lineTo(-s / 1.6, s / 2); x.fill(); },
  star: (x, s) => { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s / 3.4 : s / 1.4, a = i * Math.PI / 5; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.fill(); },
  heart: (x, s) => { x.beginPath(); x.moveTo(0, s / 2); x.bezierCurveTo(-s, -s / 6, -s / 2, -s / 1.4, 0, -s / 5); x.bezierCurveTo(s / 2, -s / 1.4, s, -s / 6, 0, s / 2); x.fill(); },
  bolt: (x, s) => { x.beginPath(); [[.1, -1], [-.5, .1], [0, .1], [-.2, 1], [.5, -.2], [.05, -.2]].forEach(p => x.lineTo(p[0] * s, p[1] * s)); x.fill(); },
  flake: (x, s) => { x.lineWidth = 1.6; x.strokeStyle = x.fillStyle; x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.moveTo(Math.cos(a) * s / 1.4, Math.sin(a) * s / 1.4); x.lineTo(-Math.cos(a) * s / 1.4, -Math.sin(a) * s / 1.4); } x.stroke(); },
  px: (x, s) => x.fillRect(-s / 2.4, -s / 2.4, s / 1.2, s / 1.2),
  bubble: (x, s) => { x.lineWidth = 2; x.strokeStyle = x.fillStyle; x.beginPath(); x.arc(0, 0, s / 2, 0, 7); x.stroke(); x.beginPath(); x.arc(-s / 6, -s / 6, s / 9, 0, 7); x.fill(); },
  bat: (x, s) => { x.beginPath(); x.moveTo(0, -s / 5); x.quadraticCurveTo(s / 2, -s, s * 1.1, -s / 5); x.quadraticCurveTo(s / 1.6, -s / 5, s / 2, s / 4); x.quadraticCurveTo(s / 4, 0, 0, s / 2); x.quadraticCurveTo(-s / 4, 0, -s / 2, s / 4); x.quadraticCurveTo(-s / 1.6, -s / 5, -s * 1.1, -s / 5); x.quadraticCurveTo(-s / 2, -s, 0, -s / 5); x.fill(); },
  leaf: (x, s) => { x.beginPath(); x.ellipse(0, 0, s / 1.5, s / 3.6, 0, 0, 7); x.fill(); }
};
let cv = null, x = null, ps = [], raf = 0, prev = 0;
function spawn(list) {
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv); x = cv.getContext('2d'); }
  const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; x.setTransform(d, 0, 0, d, 0, 0);
  ps.push(...list); if (ps.length > 500) ps.splice(0, ps.length - 500); if (!raf) { prev = performance.now(); raf = requestAnimationFrame(tick); }
}
function tick(t) {
  const k = Math.min(3, (t - prev) / 16.7); prev = t; x.clearRect(0, 0, innerWidth, innerHeight);
  ps = ps.filter(p => (p.age += k) < p.life && p.y < innerHeight + 40);
  for (const p of ps) {
    p.vy += p.g * k; p.vx *= p.drag ** k; p.vy *= p.drag ** k; p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k;
    x.save(); x.globalAlpha = Math.min(1, (p.life - p.age) / 14); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; DRAW[p.k](x, p.s); x.restore();
  }
  if (ps.length) raf = requestAnimationFrame(tick); else { raf = 0; cv.remove(); cv = null; }
}
const R = (a, b) => a + Math.random() * (b - a);
const kinds = () => SHAPE[document.documentElement.dataset.world] || SHAPE.blocs;
const colors = () => [css('--acc'), css('--pop') || css('--best'), css('--light'), css('--last'), css('--acc')];
export function confetti(n = 120) {
  if (off('no-fx')) return; const K = kinds(), c = colors();
  spawn(Array.from({ length: n }, (_, i) => { const L = i % 2; return { x: L ? -10 : innerWidth + 10, y: innerHeight * R(.45, .8), vx: (L ? 1 : -1) * R(5, 20), vy: R(-20, -7), g: .42, drag: .985, s: R(8, 16), r: R(0, 6), vr: R(-.2, .2), c: c[i % c.length], k: K[i % K.length], age: 0, life: 190 }; }));
}
export function burst(px, py, n = 16, size = 1) {
  if (off('no-fx')) return; const K = kinds(), c = colors();
  spawn(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + R(-.2, .2), v = R(3, 8) * size; return { x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: .22, drag: .93, s: R(6, 12) * size, r: R(0, 6), vr: R(-.3, .3), c: c[i % c.length], k: K[i % K.length], age: 0, life: 38 }; }));
}
export function shake(el) {
  if (!el || off('no-fx')) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 500);
}
// Onde au point touché
addEventListener('pointerdown', e => {
  if (off('no-click') || !e.target.closest?.('button, a, .tog, .swatch, input[type=range]') || e.target.closest('.board')) return;
  const r = document.createElement('i'); r.className = 'tapfx'; r.style.left = `${e.clientX}px`; r.style.top = `${e.clientY}px`; document.body.appendChild(r); setTimeout(() => r.remove(), 480);
}, { passive: true });
// Scène plein écran, coupée au premier toucher
export function scene(html, cls, ms, done) {
  document.querySelector('.scene')?.end?.(true);
  const s = document.createElement('div'); s.className = `scene ${cls}`; s.innerHTML = html; document.body.appendChild(s);
  let live = true; const stop = e => { if (!e || e.type !== 'keydown' || ['Enter', ' ', 'Escape'].includes(e.key)) s.end(); };
  s.end = silent => { if (!live) return; live = false; clearTimeout(t); removeEventListener('pointerdown', stop, true); removeEventListener('keydown', stop, true); s.classList.add('bye'); setTimeout(() => s.remove(), silent ? 0 : 260); if (!silent) done?.(); };
  const t = setTimeout(() => s.end(), ms); setTimeout(() => { if (live) { addEventListener('pointerdown', stop, true); addEventListener('keydown', stop, true); } }, 120);
  return s;
}
export const dropScene = () => document.querySelector('.scene')?.end?.(true);
export const still = calm;
