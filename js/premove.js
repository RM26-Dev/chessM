// Coups d'avance : cases que la pièce pourra viser une fois l'adversaire passé
const FILES = 'abcdefgh';
const RAYS = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
RAYS.q = [...RAYS.r, ...RAYS.b];
const JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

// Ses propres pièces bloquent, celles de l'adversaire peuvent encore bouger.
// retake : autorise une case occupée par sa pièce, pour reprendre si elle est capturée
export function preMoves(chess, from, retake = false) {
  const p = chess.get(from); if (!p) return [];
  const f = FILES.indexOf(from[0]), r = +from[1], out = [];
  const at = (x, y) => (x < 0 || x > 7 || y < 1 || y > 8 ? null : FILES[x] + y);
  const own = sq => chess.get(sq)?.color === p.color;
  const add = (x, y) => { const to = at(x, y); if (!to) return false; const mine = own(to); if (!mine || (retake && chess.get(to).type !== 'k')) out.push({ from, to }); return !mine; };
  if (p.type === 'p') {
    const d = p.color === 'w' ? 1 : -1, one = at(f, r + d);
    if (one && !own(one)) { out.push({ from, to: one }); const two = at(f, r + 2 * d); if (r === (d > 0 ? 2 : 7) && !own(two)) out.push({ from, to: two }); }
    add(f - 1, r + d); add(f + 1, r + d);
  } else if (p.type === 'n') JUMPS.forEach(([x, y]) => add(f + x, r + y));
  else if (p.type === 'k') {
    RAYS.q.forEach(([x, y]) => add(f + x, r + y));
    const can = chess.getCastlingRights(p.color);
    if (can.k && !own(`f${r}`) && !own(`g${r}`)) out.push({ from, to: `g${r}` });
    if (can.q && !own(`d${r}`) && !own(`c${r}`) && !own(`b${r}`)) out.push({ from, to: `c${r}` });
  } else for (const [x, y] of RAYS[p.type]) for (let i = 1; i < 8 && add(f + x * i, r + y * i); i++);
  return out;
}

// Échiquier imaginé : la position une fois les coups d'avance joués. n : nombre de coups encore jouables
export function ahead(chess, queue, color) {
  const map = new Map(chess.board().flat().filter(Boolean).map(p => [p.square, { type: p.type, color: p.color }])), gone = new Set();
  let n = 0;
  for (const m of queue) {
    const p = map.get(m.from); if (!p || p.color !== color) break;
    map.delete(m.from); gone.add(m.from);
    if (p.type === 'k' && Math.abs(FILES.indexOf(m.from[0]) - FILES.indexOf(m.to[0])) === 2) {
      const r = m.from[1], [a, b] = m.to[0] === 'g' ? ['h', 'f'] : ['a', 'd'], t = map.get(a + r); if (t) { map.delete(a + r); map.set(b + r, t); }
    }
    map.set(m.to, p.type === 'p' && '18'.includes(m.to[1]) ? { type: m.promotion || 'q', color } : p); n++;
  }
  let fen = '';
  for (let r = 8; r > 0; r--) { let e = 0; for (const f of FILES) { const p = map.get(f + r); if (!p) { e++; continue; } fen += (e || '') + (p.color === 'w' ? p.type.toUpperCase() : p.type); e = 0; } fen += (e || '') + (r > 1 ? '/' : ''); }
  return {
    n, fen, get: sq => map.get(sq),
    getCastlingRights: c => { const o = chess.getCastlingRights(c), r = c === 'w' ? 1 : 8; return { k: o.k && !gone.has(`e${r}`) && !gone.has(`h${r}`), q: o.q && !gone.has(`e${r}`) && !gone.has(`a${r}`) }; }
  };
}
