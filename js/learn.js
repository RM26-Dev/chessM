// Apprendre : école des pièces (mini-défis) et carnet d'erreurs (tes propres positions à rejouer)
import { Chess } from '../lib/chess.js';
import { Board } from './board.js?v=12';
import { evalPosition, classifyMove } from './analysis.js?v=12';
import { explain, sayMove, whyNot, reason } from './coach.js?v=12';
import { play } from './sound.js?v=12';
import { confetti } from './fx.js?v=12';
import { ic, pieceImg } from './ui.js?v=12';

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
const lessonFen = (p, at, foes) => menFen({ ...foes, [at]: p.toUpperCase() });
const menFen = men => { const out = []; for (let y = 7; y >= 0; y--) { let row = '', gap = 0; for (let x = 0; x < 8; x++) { const c = men[sq(x, y)]; if (c) { row += (gap || '') + c; gap = 0; } else gap++; } out.push(row + (gap || '')); } return out.join('/') + ' w - - 0 1'; };

// ---------- Règles ----------
export const RULES = {
  win: { name: 'Gagner la partie', levels: [
    { name: 'Échec', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', say: 'Attaquer le roi adverse, c\'est faire échec. Il est alors obligé de se protéger.', goal: 'Attaque le roi noir avec ta tour.', ok: (m, c) => c.inCheck(), win: 'Échec ! Le roi noir doit réagir tout de suite.', no: 'Le roi noir n\'est pas attaqué.' },
    { name: 'Échec et mat', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', say: 'Si le roi attaqué ne peut ni fuir, ni être protégé, c\'est échec et mat : la partie est gagnée.', goal: 'Trouve l\'échec et mat en un coup.', ok: (m, c) => c.isCheckmate(), win: 'Échec et mat. Ses propres pions empêchent le roi de fuir.', no: 'Le roi noir s\'en sort encore. Vise la dernière rangée.' },
    { name: 'Sortir d\'un échec', fen: '4r1k1/5ppp/8/8/8/8/3B1PPP/4K2R w - - 0 1', say: 'Ton roi est attaqué par la tour. Trois solutions : déplacer le roi, mettre une pièce devant, ou prendre l\'attaquant.', goal: 'Mets ton roi à l\'abri.', ok: () => true, win: 'Ton roi est en sécurité. Tant qu\'il est en échec, aucun autre coup n\'est permis.', no: '' },
    { name: 'Le piège du pat', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', say: 'Si l\'adversaire n\'est pas en échec mais ne peut plus bouger, c\'est un pat : partie nulle, même si tu as une dame de plus.', goal: 'Fais échec et mat, sans provoquer de pat.', ok: (m, c) => c.isCheckmate(), win: 'Mat ! Le roi protège la dame, le roi noir ne peut pas la prendre.', no: 'Ce n\'est pas encore mat. Rapproche la dame du roi noir, protégée par ton roi.' },
    { name: 'Mat avec deux tours', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', say: 'Une tour enferme le roi sur le bord, l\'autre donne le coup final.', goal: 'Termine la partie en un coup.', ok: (m, c) => c.isCheckmate(), win: 'C\'est le mat le plus utile à connaître pour finir une partie gagnée.', no: 'Garde une tour sur la septième rangée et attaque avec l\'autre.' }] },
  special: { name: 'Coups spéciaux', levels: [
    { name: 'Le petit roque', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', say: 'Une fois par partie, le roi et la tour bougent ensemble. Il faut qu\'ils n\'aient pas encore bougé et que la voie soit libre et sans danger.', goal: 'Avance ton roi de deux cases vers la tour.', ok: m => m.flags.includes('k'), win: 'La tour saute par-dessus le roi. Il est à l\'abri derrière ses pions.', no: 'Déplace le roi de e1 en g1, la tour suivra.' },
    { name: 'Le grand roque', fen: '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', say: 'De l\'autre côté, c\'est le même principe : le roi avance de deux cases vers la tour.', goal: 'Fais le grand roque.', ok: m => m.flags.includes('q'), win: 'Le roi arrive en c1 et la tour en d1.', no: 'Déplace le roi de e1 en c1.' },
    { name: 'La promotion', fen: '8/P3k3/8/8/8/8/8/4K3 w - - 0 1', say: 'Un pion qui atteint la dernière rangée se transforme, presque toujours en dame.', goal: 'Fais arriver ton pion au bout.', ok: m => !!m.promotion, win: 'Voilà une nouvelle pièce. On peut avoir plusieurs dames en même temps.', no: 'Avance le pion en a8.' },
    { name: 'La prise en passant', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', say: 'Le pion noir vient d\'avancer de deux cases, juste à côté du tien. Tu peux le prendre comme s\'il n\'avait avancé que d\'une, mais seulement maintenant.', goal: 'Prends-le en diagonale, en d6.', ok: m => m.flags.includes('e'), win: 'C\'est la règle la plus surprenante du jeu. Tu ne te feras plus avoir.', no: 'Avance ton pion en diagonale, derrière le pion noir.' }] }
};

// ---------- Carnet ----------
const DAY = 864e5, WAIT = [0, 1, 3, 7];
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
export function noteErrors(store, A, h, my, opp) {
  const N = store.d.notes ||= []; let added = 0;
  h.forEach((m, i) => {
    if (m.color !== my || !['mistake', 'blunder', 'miss'].includes(A.cls[i].cls)) return;
    const evB = A.evals[i];
    if (!evB.best || evB.best === m.lan || N.some(n => n.fen === m.before)) return;
    const x = explain({ m, ply: i, cls: A.cls[i].cls, evB, evA: A.evals[i + 1], me: true, took: A.cls[i].took });
    N.push({ fen: m.before, played: m.lan, said: x.what, why: x.why, evB: { ...evB, pv: evB.pv?.slice(0, 5) }, ply: i, opp, box: 0, due: dayNo() }); added++;
  });
  if (N.length > 60) N.splice(0, N.length - 60);
  if (added) store.save();
  return added;
}
export const dueNotes = store => (store.d.notes || []).filter(n => n.box < WAIT.length && n.due <= dayNo());

export function createLearn({ $, store, engine, showScreen, engineError, refresh3d, toast }) {
  const board = new Board($('#sboard'), { onMove: mv => (S?.kind === 'school' ? stepLesson(mv) : S?.kind === 'rule' ? stepRule(mv) : S?.kind === 'note' && tryNote(mv)), coordsOut: true });
  let S = null, real = false;
  board.onHeld = () => toast('Touche une case marquée d\'un point.');
  board.onIllegal = (a, b) => S?.kind !== 'school' && toast(whyNot(S.kind === 'rule' ? S.L.fen : S.n.fen, a, b));
  const card = (k, img, name, sub) => `<button class="lesson" data-act="rule" data-k="${k}">${pieceImg(img, 'w')}<b>${name}</b><small>${sub}</small></button>`;
  const panel = (title, text, extra = '', btns = '') => { $('#learnPanel').innerHTML = `<div class="bilan"><h2>${title}</h2><p>${text}</p></div>${extra}${btns ? `<div class="btn-row">${btns}</div>` : ''}`; };
  const go = (k, j, label, main = true) => `<button class="btn ${main ? 'primary' : ''}" data-act="rule" data-k="${k}" data-j="${j}">${label}</button>`;
  const doneOf = k => { const st = stars(); return RULES[k] ? RULES[k].levels.filter((_, i) => st[`${k}.${i}`]).length : st[k] ? 1 : 0; };
  function reset(kind, o = {}) {
    S = { kind, ...o }; real = !!o.real; board.sticky = kind === 'school'; showScreen('learn'); turn(0); board.onTap = null; board.setOrientation('w'); board.setArrows([]); board.setBadge(null); board.setMarks([]);
    $('#sboard').classList.remove('no-co'); board.v3?.showCoords(true);
  }

  board.on3d = () => { board.v3.turn(S?.kind === 'setup' && !S.set ? S.q : 0); board.v3.showCoords(!$('#sboard').classList.contains('no-co')); };
  function turn(q) { $('#sboard').style.setProperty('--turn', `${q * 90}deg`); board.v3?.turn(q); }
  const flat = () => `<button class="btn" data-act="lessonView">${real ? 'Plateau à plat' : 'Plateau en 3D'}</button>`;

  // Règles : une position, un objectif
  function openRule(k, j = 0) {
    if (k === 'setup') return openSetup(); if (k === 'coord') return openCoord(); if (k === 'write') return openWrite();
    const R = RULES[k], L = R.levels[j];
    reset('rule', { k, j, L, done: false }); drawRule();
  }
  function drawRule(text) {
    const R = RULES[S.k], L = S.L, n = R.levels.length, c = new Chess(L.fen);
    if (!S.done) board.setPosition(L.fen, { check: c.inCheck() ? c.findPiece({ type: 'k', color: 'w' })[0] : null });
    board.setInteractive(S.done ? null : 'w', s => c.moves({ square: s, verbose: true }));
    $('#learnTop').innerHTML = `<b>${R.name}</b><span>${S.j + 1} sur ${n}</span>`;
    if (S.done) panel('Bien joué', L.win, '', S.j + 1 < n ? go(S.k, S.j + 1, R.levels[S.j + 1].name) : S.k === 'win' ? go('special', 0, 'Coups spéciaux') : '<button class="btn primary" data-act="firstGame">Jouer contre Pousse</button>' + go('setup', 0, 'Installer un vrai plateau', false));
    else panel(L.name, text || L.say, `<p class="goal"><b>${L.goal}</b></p>`);
  }
  function stepRule(mv) {
    const L = S.L; let m; try { m = new Chess(L.fen).move(mv); } catch { return; }
    const c = new Chess(m.after), cur = S;
    play(c.inCheck() ? 'check' : m.captured ? 'capture' : /[kq]/.test(m.flags) ? 'castle' : 'move');
    if (L.ok(m, c)) {
      S.done = true; stars()[`${S.k}.${S.j}`] = 1; store.save(); play('success');
      board.setPosition(m.after, { move: m, lastMove: m, check: c.inCheck() ? c.findPiece({ type: 'k', color: 'b' })[0] : null }); drawRule(); return;
    }
    board.setPosition(m.after, { move: m, lastMove: m }); board.setInteractive(null); play('error');
    panel('Pas tout à fait', c.isStalemate() ? 'C\'est un pat : les noirs ne sont pas en échec, mais ne peuvent plus bouger. La partie est nulle !' : L.no);
    setTimeout(() => { if (S === cur) drawRule(`${c.isStalemate() ? 'Évite le pat. ' : ''}${L.say}`); }, 2200);
  }

  // Installer le plateau
  const SETUP = [['r', ['a1', 'h1'], 'la tour', 'Les tours se placent dans les coins.'], ['n', ['b1', 'g1'], 'le cavalier', 'Les cavaliers sont juste à côté des tours.'], ['b', ['c1', 'f1'], 'le fou', 'Les fous viennent ensuite, à côté des cavaliers.'],
    ['q', ['d1'], 'la dame', 'La dame va sur sa couleur : la dame blanche sur une case blanche.'], ['k', ['e1'], 'le roi', 'Le roi prend la dernière place, à côté de la dame.'], ['p', [...'abcdefgh'].map(f => f + 2), 'les pions', 'Les pions forment une ligne devant les autres pièces.']];
  function openSetup() { reset('setup', { i: 0, men: {}, q: 1, real: true }); board.setInteractive(null); board.setPosition(menFen({}), {}); $('#sboard').classList.add('no-co'); board.v3?.showCoords(false); turn(1); drawTurn(); }
  function drawTurn(text) {
    $('#learnTop').innerHTML = '<b>Installer le plateau</b><span>Pour commencer</span>';
    panel('Dans quel sens ?', text || 'Le plateau vient d\'être posé sur la table. Tourne-le pour que la case en bas à droite, de ton côté, soit claire.', '', '<button class="btn" data-act="turnBoard">Tourner</button><button class="btn primary" data-act="turnOk">C\'est bon</button>' + flat());
  }
  function turnBoard() { if (S?.kind !== 'setup' || S.set) return; S.q++; turn(S.q); play('move'); }
  function turnOk() {
    if (S?.kind !== 'setup' || S.set) return;
    if (S.q % 2) { play('error'); drawTurn('Regarde le coin en bas à droite : il est foncé. Encore un quart de tour.'); return; }
    S.set = true; turn(0); $('#sboard').classList.remove('no-co'); board.v3?.showCoords(true); play('success'); board.onTap = tapSetup; drawSetup();
  }
  function drawSetup(text) {
    const end = S.i >= SETUP.length, [t, , name] = SETUP[S.i] || [];
    board.setPosition(menFen(S.men), {});
    $('#learnTop').innerHTML = `<b>Installer le plateau</b><span>${Math.min(S.i + 1, 6)} sur 6</span>`;
    if (end) { board.onTap = null; stars().setup = 1; store.save(); panel('Plateau prêt', 'Tu peux installer un vrai jeu les yeux fermés. Les blancs jouent toujours en premier.', '', go('coord', 0, 'Lire les cases') + go('setup', 0, 'Refaire', false)); return; }
    panel(`Où va ${name} ?`, text || ('Touche la bonne case pour les blancs. Les noirs se placent en miroir.'), `<p class="ask-piece">${pieceImg(t, 'w')}</p>`, flat());
  }
  function tapSetup(sq) {
    const [t, ok, , why] = SETUP[S.i];
    if (!ok.includes(sq)) { play('error'); board.flash(sq, 'bad', 700); return drawSetup(why); }
    for (const s of ok) { S.men[s] = t.toUpperCase(); S.men[s[0] + (9 - s[1])] = t; }
    S.i++; play(S.i === SETUP.length ? 'success' : 'move'); drawSetup(S.i < SETUP.length ? `Exact. ${why}` : '');
  }

  // Lire les cases
  function openCoord() { reset('coord', { n: 0, good: 0, real: true }); board.setPosition(menFen({}), {}); board.setInteractive(null); board.onTap = tapCoord; askCoord(); }
  function askCoord(text) {
    const hide = S.n >= 5; $('#sboard').classList.toggle('no-co', hide); board.v3?.showCoords(!hide);
    $('#learnTop').innerHTML = `<b>Lire les cases</b><span>${Math.min(S.n + 1, 10)} sur 10</span>`;
    if (S.n >= 10) { board.onTap = null; stars().coord = 1; store.save(); play('success'); $('#sboard').classList.remove('no-co'); board.v3?.showCoords(true); panel(`${S.good} sur 10`, S.good >= 8 ? 'Tu lis le plateau comme il faut.' : 'Encore une série et ça viendra tout seul.', '', go('write', 0, 'Noter ses coups') + go('coord', 0, 'Refaire', false)); return; }
    let q; do q = 'abcdefgh'[Math.random() * 8 | 0] + (1 + (Math.random() * 8 | 0)); while (q === S.q); S.q = q;
    panel(`Touche ${q}`, text || (S.n === 5 ? 'Maintenant sans les repères, comme sur certains plateaux.' : 'La lettre donne la colonne, le chiffre donne la rangée.'), '', flat());
  }
  function tapCoord(sq) {
    const ok = sq === S.q; if (ok) S.good++;
    play(ok ? 'move' : 'error'); board.flash(S.q, 'good', 700); if (!ok) board.flash(sq, 'bad', 700);
    S.n++; askCoord(ok ? (S.n === 5 ? '' : 'Exact.') : `C'était ${sq}. La bonne case est en vert.`);
  }

  // Noter ses coups
  const WRITE = [['e4', ['e4', '4e', 'Ce4'], 'Pour un pion, on écrit seulement la case d\'arrivée.'], ['e5'], ['Nf3', ['f3', 'Cf3', 'Rf3'], 'C pour cavalier, puis la case d\'arrivée. R désigne le roi.'], ['Nc6'], ['Bb5', ['Fb5', 'b5', 'Tb5'], 'F pour fou. T désigne la tour et D la dame.'], ['a6'], ['Bxc6', ['Fc6', 'xFc6', 'Fxc6'], 'Le x indique une prise.'], ['dxc6'], ['O-O', ['O-O', 'Rg1', 'O-O-O'], 'O-O pour le petit roque, O-O-O pour le grand.']];
  const RIGHT = { e4: 'e4', Nf3: 'Cf3', Bb5: 'Fb5', Bxc6: 'Fxc6', 'O-O': 'O-O' };
  function openWrite() { reset('write', { i: 0, c: new Chess(), good: 0, sheet: [], real: true }); board.setPosition(S.c.fen(), {}); board.setInteractive(null); askWrite(); }
  function askWrite() {
    const n = Math.floor(S.i / 2); $('#learnTop').innerHTML = `<b>Noter ses coups</b><span>${Math.min(n + 1, 5)} sur 5</span>`;
    if (S.i >= WRITE.length) { stars().write = 1; store.save(); play('success'); panel(`${S.good} sur 5`, 'En tournoi, chaque joueur note tous les coups. Tu sais remplir ta feuille.', sheet(), go('write', 0, 'Refaire', false) + '<button class="btn primary" data-act="tab" data-v="play">Jouer comme en club</button>'); return; }
    const m = S.c.move(WRITE[S.i][0]); S.wait = false; play(m.captured ? 'capture' : 'move'); board.setPosition(m.after, { move: m, lastMove: m });
    panel('Comment écris-tu ce coup ?', 'Regarde le dernier coup des blancs, puis choisis la bonne écriture.', sheet(), WRITE[S.i][1].map((t, i) => `<button class="btn" data-act="quiz" data-v="${i}">${t}</button>`).join(''));
  }
  const sheet = () => (S.sheet.length ? `<p class="sheet">${S.sheet.map((x, i) => `<span>${i + 1}. ${x}</span>`).join('')}</p>` : '');
  function answer(v) {
    if (S?.kind !== 'write' || S.wait) return;
    const [san, opts, why] = WRITE[S.i], right = RIGHT[san], ok = opts[v] === right, cur = S; S.wait = true; if (ok) S.good++;
    play(ok ? 'move' : 'error'); S.sheet.push(right);
    panel(ok ? 'Exact' : `On écrit ${right}`, why, sheet());
    setTimeout(() => {
      if (S !== cur) return;
      const r = WRITE[S.i + 1]; if (r) { const m = S.c.move(r[0]); board.setPosition(m.after, { move: m, lastMove: m }); S.sheet[S.sheet.length - 1] += ` ${r[0].replace('N', 'C')}`; }
      S.i += 2; setTimeout(() => { if (S === cur) askWrite(); }, 700);
    }, ok ? 1500 : 2600);
  }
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
    const sub = k => { const n = doneOf(k), t = RULES[k]?.levels.length; return t ? (n ? `${n} sur ${t} réussis` : `${t} situations`) : n ? 'Réussi' : { setup: 'Où vont les pièces', coord: 'Trouver e4 sans hésiter', write: 'Remplir sa feuille' }[k]; };
    $('#rules').innerHTML = card('win', 'k', 'Gagner la partie', sub('win')) + card('special', 'p', 'Coups spéciaux', sub('special'));
    $('#real').innerHTML = card('setup', 'r', 'Installer le plateau', sub('setup')) + card('coord', 'b', 'Lire les cases', sub('coord')) + card('write', 'n', 'Noter ses coups', sub('write'));
  }

  function openLesson(i, j) {
    const st = stars(), L = LESSONS[i];
    if (j == null) j = Math.max(0, L.levels.findIndex((_, k) => !st[`${i}.${k}`]));
    const lv = L.levels[j];
    reset('school');
    S = { kind: 'school', i, j, at: lv.at, foes: { ...lv.foes }, n: 0, par: par(L.p, lv), done: false, promoted: false };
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
        <div class="btn-row">${last && lastPiece ? go('win', 0, 'Gagner la partie') : `<button class="btn primary" data-act="lesson" data-i="${last ? S.i + 1 : S.i}" data-j="${last ? 0 : S.j + 1}">${last ? LESSONS[S.i + 1].name : 'Défi suivant'}</button>`}<button class="btn" data-act="lesson" data-i="${S.i}" data-j="${S.j}">Refaire</button></div>`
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
    reset('end');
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
    S.state = 'show'; board.setPosition(n.fen, {}); board.setArrows([{ from: m.from, to: m.to, color: 'var(--best)' }]); drawNote(`${sayMove(m, true)}. ${reason(m, n.ply)}`);
  }

  return { board, home, get real() { return real; }, turnBoard, turnOk, view: () => { real = !real; refresh3d(); document.querySelector('[data-act=lessonView]').textContent = real ? 'Plateau à plat' : 'Plateau en 3D'; }, close: () => { S = null; board.onTap = null; }, rule: openRule, quiz: answer, start: () => openLesson(0), get active() { return !!S; }, get state() { return S; }, notes: openNotes, noteShow: show,
    lesson: b => openLesson(+b.dataset.i, b.dataset.j != null ? +b.dataset.j : null),
    noteAgain: () => { S.state = 'try'; board.setPosition(S.n.fen, {}); drawNote(); } };
}
