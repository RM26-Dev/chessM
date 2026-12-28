// Apprendre : école des pièces (mini-défis) et carnet d'erreurs (tes propres positions à rejouer)
import { Chess } from '../lib/chess.js';
import { Board } from './board.js?v=10';
import { evalPosition, classifyMove } from './analysis.js?v=10';
import { explain, sayMove } from './coach.js?v=10';
import { play } from './sound.js?v=10';
import { confetti } from './fx.js?v=10';
import { ic, pieceImg } from './ui.js?v=10';

// ---------- École ----------
// foes : pièces noires immobiles à prendre ; danger : interdiction de finir sur une case qu'elles attaquent
export const LESSONS = [
  { p: 'r', name: 'La tour', rule: 'Elle avance en ligne droite, aussi loin qu\'elle veut, tant que rien ne la bloque.', levels: [
    { at: 'a1', foes: { a6: 'p', f6: 'p' } }, { at: 'd4', foes: { d7: 'p', b7: 'p', b2: 'p', g2: 'p' } }, { at: 'h1', foes: { h5: 'p', c5: 'n', c8: 'p', e8: 'p', e2: 'p' } }] },
  { p: 'b', name: 'Le fou', rule: 'Il glisse en diagonale. Il reste donc toute la partie sur la même couleur de case.', levels: [
    { at: 'c1', foes: { g5: 'p', e7: 'p' } }, { at: 'f1', foes: { b5: 'p', d7: 'p', h3: 'p' } }, { at: 'a1', foes: { d4: 'p', g7: 'p', f8: 'p', c5: 'p', b6: 'p' } }] },
  { p: 'q', name: 'La dame', rule: 'Elle réunit la tour et le fou : lignes droites et diagonales. C\'est la pièce la plus forte.', levels: [
    { at: 'd1', foes: { d6: 'p', g3: 'p' } }, { at: 'a4', foes: { e8: 'p', e2: 'p', h5: 'p', c5: 'p' } }, { at: 'h8', foes: { a1: 'p', a7: 'p', d4: 'p', g7: 'p', g2: 'p' } }] },
  { p: 'k', name: 'Le roi', rule: 'Il avance d\'une seule case, dans toutes les directions. Il ne peut jamais aller sur une case attaquée.', levels: [
    { at: 'e1', foes: { f2: 'p', g3: 'p' } }, { at: 'd4', foes: { e6: 'r', c4: 'p' }, danger: true }] },
  { p: 'n', name: 'Le cavalier', rule: 'Il se déplace en L : deux cases tout droit, puis une sur le côté. C\'est le seul qui saute par-dessus les autres.', levels: [
    { at: 'b1', foes: { c3: 'p', d5: 'p' } }, { at: 'g1', foes: { e2: 'p', f4: 'p', d5: 'p', c7: 'p' } }, { at: 'd4', foes: { d5: 'p', e4: 'p', c4: 'p', f6: 'p' } }] },
  { p: 'p', name: 'Le pion', rule: 'Il avance tout droit, d\'une case (ou deux au premier coup), mais il prend en diagonale. Au bout, il devient une dame.', levels: [
    { at: 'e2', foes: { d5: 'p', e6: 'p' } }, { at: 'b2', foes: { c3: 'p', d5: 'p', c6: 'p', d7: 'n' } }] }
];
const DIRS = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };
DIRS.q = DIRS.k = [...DIRS.r, ...DIRS.b];
const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1];
const sq = (x, y) => (x < 0 || x > 7 || y < 0 || y > 7 ? null : 'abcdefgh'[x] + (y + 1));

function reach(p, at, occ) {
  const [x, y] = xy(at), out = [];
  for (const [dx, dy] of DIRS[p]) for (let k = 1; k <= ('rbq'.includes(p) ? 7 : 1); k++) {
    const s = sq(x + dx * k, y + dy * k); if (!s) break;
    out.push(s); if (occ.has(s)) break;
  }
  return out;
}
function attacked(foes, except, at) {
  const occ = new Set(Object.keys(foes)); if (except) occ.delete(except);
  return [...occ].some(s => {
    if (foes[s] === 'p') { const [x, y] = xy(s); return [sq(x - 1, y - 1), sq(x + 1, y - 1)].includes(at); }
    return reach(foes[s], s, new Set([...occ, at])).includes(at);
  });
}
export function lessonMoves(p, at, foes, danger) {
  const occ = new Set(Object.keys(foes)); let to;
  if (p === 'p') {
    const [x, y] = xy(at), one = sq(x, y + 1), two = sq(x, y + 2);
    to = [sq(x - 1, y + 1), sq(x + 1, y + 1)].filter(s => s && occ.has(s));
    if (one && !occ.has(one)) { to.push(one); if (y === 1 && !occ.has(two)) to.push(two); }
  } else to = reach(p, at, occ);
  return danger ? to.filter(s => !attacked(foes, foes[s] ? s : null, s)) : to;
}
// Nombre minimal de coups, par parcours en largeur
export function par(p, lv) {
  let front = [[lv.at, lv.foes]]; const seen = new Set();
  for (let n = 1; n <= 16 && front.length; n++) {
    const next = [];
    for (const [at, foes] of front) for (const to of lessonMoves(p, at, foes, lv.danger)) {
      const f = { ...foes }; delete f[to];
      if (!Object.keys(f).length) return n;
      const k = to + Object.keys(f).sort(); if (!seen.has(k)) { seen.add(k); next.push([to, f]); }
    }
    front = next;
  }
  return null;
}
function lessonFen(p, at, foes) {
  let out = [];
  for (let y = 7; y >= 0; y--) {
    let row = '', gap = 0;
    for (let x = 0; x < 8; x++) {
      const s = sq(x, y), c = s === at ? p.toUpperCase() : foes[s];
      if (c) { row += (gap || '') + c; gap = 0; } else gap++;
    }
    out.push(row + (gap || ''));
  }
  return out.join('/') + ' w - - 0 1';
}

// ---------- Carnet ----------
const DAY = 864e5, WAIT = [0, 1, 3, 7];
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
export function noteErrors(store, A, h, my, opp) {
  const N = store.d.notes ||= []; let added = 0;
  h.forEach((m, i) => {
    if (m.color !== my || !['mistake', 'blunder', 'miss'].includes(A.cls[i].cls)) return;
    const evB = A.evals[i];
    if (!evB.best || evB.best === m.lan || N.some(n => n.fen === m.before)) return;
    const x = explain({ m, ply: i, cls: A.cls[i].cls, evB, evA: A.evals[i + 1], me: true });
    N.push({ fen: m.before, played: m.lan, said: x.what, why: x.why, evB: { ...evB, pv: evB.pv?.slice(0, 5) }, ply: i, opp, box: 0, due: dayNo() }); added++;
  });
  if (N.length > 60) N.splice(0, N.length - 60);
  if (added) store.save();
  return added;
}
export const dueNotes = store => (store.d.notes || []).filter(n => n.box < WAIT.length && n.due <= dayNo());

export function createLearn({ $, store, engine, showScreen, engineError }) {
  const board = new Board($('#sboard'), { onMove: mv => (S?.kind === 'school' ? stepLesson(mv) : S && tryNote(mv)), coordsOut: true });
  let S = null;
  const stars = () => (store.d.school ||= {});
  const starRow = n => `<span class="stars" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${[1, 2, 3].map(i => ic('star', i <= n ? 'full' : 'lost')).join('')}</span>`;

  function home() {
    const st = stars(), due = dueNotes(store).length, all = store.d.notes || [], known = all.filter(n => n.box >= WAIT.length).length;
    $('#notesCard').innerHTML = `<div class="daily-text"><h2>Carnet d'erreurs</h2><p class="muted">${!all.length ? 'Analyse une partie : tes erreurs viendront se ranger ici, prêtes à être rejouées.'
      : due ? `${due} position${due > 1 ? 's' : ''} de tes parties à rejouer aujourd'hui.` : 'Rien à revoir aujourd\'hui. Tes positions reviendront au bon moment.'}${known ? ` ${known} déjà maîtrisée${known > 1 ? 's' : ''}.` : ''}</p></div>
      ${due ? '<button class="btn primary" data-act="notes">Rejouer mes erreurs</button>' : !all.length ? '<button class="btn" data-act="tab" data-v="play">Jouer une partie</button>' : ''}`;
    $('#lessons').innerHTML = LESSONS.map((L, i) => {
      const got = L.levels.reduce((a, _, j) => a + (st[`${i}.${j}`] || 0), 0);
      return `<button class="lesson" data-act="lesson" data-i="${i}">${pieceImg(L.p, 'w')}<b>${L.name}</b><small>${got ? `${got} étoiles sur ${L.levels.length * 3}` : `${L.levels.length} défis`}</small></button>`;
    }).join('');
  }

  function openLesson(i, j) {
    const st = stars(), L = LESSONS[i];
    if (j == null) j = Math.max(0, L.levels.findIndex((_, k) => !st[`${i}.${k}`]));
    const lv = L.levels[j];
    S = { kind: 'school', i, j, at: lv.at, foes: { ...lv.foes }, n: 0, par: par(L.p, lv), done: false, promoted: false };
    showScreen('learn'); board.setOrientation('w'); board.setArrows([]); board.setBadge(null);
    draw();
  }
  const pieceNow = () => (S.promoted ? 'q' : LESSONS[S.i].p);
  function draw(move) {
    const L = LESSONS[S.i], lv = L.levels[S.j], p = pieceNow();
    board.setPosition(lessonFen(p, S.at, S.foes), { move });
    const legal = at => (at === S.at && !S.done ? lessonMoves(p, at, S.foes, lv.danger).map(to => ({ from: at, to })) : []);
    board.setInteractive(S.done ? null : 'w', legal);
    if (!S.done) { board.select(S.at); }
    const left = Object.keys(S.foes).length, stuck = !S.done && !legal(S.at).length;
    const last = S.j + 1 >= L.levels.length, lastPiece = S.i + 1 >= LESSONS.length;
    $('#learnTop').innerHTML = `<b>${L.name}</b><span>Défi ${S.j + 1} sur ${L.levels.length}</span>`;
    $('#learnPanel').innerHTML = S.done ? `<div class="bilan"><h2>${S.n <= S.par ? 'Parfait' : 'Réussi'}</h2>${starRow(S.got)}<p>${S.n} coup${S.n > 1 ? 's' : ''}${S.n > S.par ? `. C'est possible en ${S.par}.` : ', impossible de faire mieux.'}</p></div>
        <div class="btn-row">${last && lastPiece ? '<button class="btn primary" data-act="tab" data-v="play">Jouer ma première partie</button>' : `<button class="btn primary" data-act="lesson" data-i="${last ? S.i + 1 : S.i}" data-j="${last ? 0 : S.j + 1}">${last ? LESSONS[S.i + 1].name : 'Défi suivant'}</button>`}<button class="btn" data-act="lesson" data-i="${S.i}" data-j="${S.j}">Refaire</button></div>`
      : `<div class="bilan"><h2>${stuck ? 'Bloqué' : 'Prends tout'}</h2><p>${stuck ? 'Plus aucun coup possible. Recommence en changeant l\'ordre.' : L.rule}</p></div>
        <p class="goal">${stuck ? '' : `Encore ${left} pièce${left > 1 ? 's' : ''} noire${left > 1 ? 's' : ''} à prendre. Coups joués : ${S.n}, objectif : ${S.par}.`}${lv.danger ? ' La tour noire surveille sa ligne et sa colonne.' : ''}</p>
        <div class="btn-row"><button class="btn ${stuck ? 'primary' : ''}" data-act="lesson" data-i="${S.i}" data-j="${S.j}">Recommencer</button></div>`;
  }
  function stepLesson({ from, to }) {
    const hit = S.foes[to], p = pieceNow();
    delete S.foes[to]; S.at = to; S.n++;
    if (p === 'p' && to[1] === '8') S.promoted = true;
    play(hit ? 'capture' : 'move');
    if (!Object.keys(S.foes).length) {
      S.done = true; S.got = S.n <= S.par ? 3 : S.n <= S.par + 2 ? 2 : 1;
      const k = `${S.i}.${S.j}`, st = stars();
      if (S.got > (st[k] || 0)) { st[k] = S.got; store.save(); }
      play('success'); if (S.got === 3) confetti(50);
    }
    draw({ from, to, flags: '' });
  }

  function openNotes() {
    const n = dueNotes(store)[0];
    showScreen('learn');
    if (!n) { S = { kind: 'end' }; $('#learnTop').innerHTML = '<b>Carnet d\'erreurs</b>'; board.setInteractive(null); $('#learnPanel').innerHTML = '<div class="bilan"><h2>Carnet à jour</h2><p>Tu as revu toutes les positions prévues. Les prochaines reviendront dans quelques jours.</p></div><div class="btn-row"><button class="btn primary" data-act="tab" data-v="learn">Terminer</button></div>'; return; }
    S = { kind: 'note', n, my: n.fen.split(' ')[1], state: 'try', id: Math.random() };
    board.setOrientation(S.my); board.setPosition(n.fen, {}); board.setBadge(null); board.setArrows([]);
    drawNote();
  }
  function drawNote(text = '') {
    const { n, state } = S, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    board.setInteractive(state === 'try' ? S.my : null, s => new Chess(n.fen).moves({ square: s, verbose: true }));
    $('#learnTop').innerHTML = `<b>Carnet d'erreurs</b><span>Encore ${dueNotes(store).length}</span>`;
    const body = {
      try: `<div class="bilan"><h2>Fais mieux cette fois</h2><p>Partie contre ${esc(n.opp)}, coup ${Math.floor(n.ply / 2) + 1}. Tu as ${S.my === 'w' ? 'les blancs' : 'les noirs'}.</p></div><div class="btn-row"><button class="btn" data-act="noteShow">Voir la réponse</button></div>`,
      wait: `<div class="bilan"><h2>Voyons voir…</h2><p>${text}</p></div>`,
      ok: `<div class="bilan"><h2>Bien trouvé</h2><p>${text}</p></div><p class="goal">${n.box >= WAIT.length ? 'Position maîtrisée.' : `Elle reviendra dans ${WAIT[n.box]} jour${WAIT[n.box] > 1 ? 's' : ''}, pour vérifier.`}</p><div class="btn-row"><button class="btn primary" data-act="notes">Continuer</button></div>`,
      no: `<div class="bilan"><h2>Pas encore</h2><p>${text}</p></div><div class="btn-row"><button class="btn primary" data-act="noteAgain">Réessayer</button><button class="btn" data-act="noteShow">Voir la réponse</button></div>`,
      show: `<div class="bilan"><h2>La réponse</h2><p>${text}</p></div><p class="goal">Dans la partie : ${esc(n.said[0].toLowerCase() + n.said.slice(1))}. ${esc(n.why)}</p><div class="btn-row"><button class="btn primary" data-act="notes">Continuer</button></div>`
    };
    $('#learnPanel').innerHTML = body[state];
  }
  async function tryNote(mv) {
    if (S.state !== 'try') return;
    const cur = S, n = S.n; let m; try { m = new Chess(n.fen).move(mv); } catch { return; }
    S.state = 'wait'; play(m.captured ? 'capture' : 'move');
    board.setPosition(m.after, { move: m, lastMove: m }); drawNote(sayMove(m, true) + '.');
    try {
      const evA = await evalPosition(engine, m.after, { depth: 13, movetime: 1200 });
      if (S !== cur) return;
      const x = explain({ m, ply: n.ply, cls: classifyMove(m, n.evB, evA).cls, evB: n.evB, evA, me: true }), ok = ['strong', 'good'].includes(x.level);
      S.state = ok ? 'ok' : 'no';
      if (ok) { if (S.missed) n.box = 1; else n.box++; n.due = dayNo() + (WAIT[n.box] || 0); } else S.missed = true;
      store.save(); play(ok ? 'success' : 'error'); board.flash(m.to, ok ? 'good' : 'bad', 900);
      drawNote(x.why);
    } catch (e) { engineError(e); if (S === cur) { S.state = 'try'; board.setPosition(n.fen, {}); drawNote(); } }
  }
  function show() {
    const n = S?.n; if (!n) return;
    const m = new Chess(n.fen).move({ from: n.evB.best.slice(0, 2), to: n.evB.best.slice(2, 4), promotion: n.evB.best[4] });
    n.box = 0; n.due = dayNo() + 1; store.save();
    S.state = 'show'; board.setPosition(n.fen, {}); board.setArrows([{ from: m.from, to: m.to, color: 'var(--best)' }]); drawNote(sayMove(m, true) + '.');
  }

  return { board, home, close: () => { S = null; }, get active() { return !!S; }, get state() { return S; }, notes: openNotes, noteShow: show,
    lesson: b => openLesson(+b.dataset.i, b.dataset.j != null ? +b.dataset.j : null),
    noteAgain: () => { S.state = 'try'; board.setPosition(S.n.fen, {}); drawNote(); } };
}
