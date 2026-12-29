// Coach : traduit l'analyse du moteur en phrases compréhensibles sans connaître la notation
import { Chess } from '../lib/chess.js';

const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const N = {
  p: { n: 'pion', g: 'm' }, n: { n: 'cavalier', g: 'm' }, b: { n: 'fou', g: 'm' },
  r: { n: 'tour', g: 'f' }, q: { n: 'dame', g: 'f' }, k: { n: 'roi', g: 'm' }
};
const other = c => (c === 'w' ? 'b' : 'w');
const cap = s => s[0].toUpperCase() + s.slice(1);
const fem = (t, m, f) => (N[t].g === 'f' ? f : m);
const un = t => `${fem(t, 'un', 'une')} ${N[t].n}`;
const mine = (t, me) => `${me ? fem(t, 'ton', 'ta') : fem(t, 'son', 'sa')} ${N[t].n}`;
const pron = t => fem(t, 'le', 'la');
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a.at(-1)}`);
const plural = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`;

export const LEVELS = {
  strong: { label: 'Très beau coup', icon: 'star', tone: 'good' },
  good: { label: 'Bon coup', icon: 'check', tone: 'good' },
  small: { label: 'Petite imprécision', icon: 'minus', tone: 'mid' },
  missed: { label: 'Occasion ratée', icon: 'eye', tone: 'mid' },
  bad: { label: 'Erreur', icon: 'x', tone: 'bad' },
  awful: { label: 'Grosse erreur', icon: 'triangle-alert', tone: 'bad' }
};
const LEVEL_OF = { brilliant: 'strong', great: 'strong', best: 'good', excellent: 'good', good: 'good', inaccuracy: 'small', miss: 'missed', mistake: 'bad', blunder: 'awful' };
export const levelOf = cls => LEVEL_OF[cls];

export const toMove = (fen, uci) => {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
};

// « Ton cavalier prend le pion en e5 »
export function sayMove(m, me) {
  if (/[kq]/.test(m.flags)) return `${me ? 'Tu mets ton' : 'L\'adversaire met son'} roi à l'abri (roque)`;
  const who = cap(mine(m.piece, me));
  let s = m.captured ? `${who} prend ${pron(m.captured)} ${N[m.captured].n} en ${m.to}` : `${who} va en ${m.to}`;
  if (m.promotion) s += ` et devient ${un(m.promotion)}`;
  return s;
}

// Ce qu'une prise rapporte une fois les échanges terminés sur la case
function exchange(fen, m) {
  if (!m?.captured) return 0;
  const c = new Chess(fen);
  try { c.move(m); } catch { return 0; }
  return V[m.captured] - bestRecapture(c, m.to, 0);
}
function bestRecapture(c, sq, depth) {
  if (depth > 6) return 0;
  const r = c.moves({ verbose: true }).filter(x => x.to === sq && x.captured).sort((a, b) => V[a.piece] - V[b.piece])[0];
  if (!r) return 0;
  c.move(r);
  const g = V[r.captured] - bestRecapture(c, sq, depth + 1);
  c.undo();
  return Math.max(0, g);
}

// Personne ne peut légalement reprendre sur la case
const isFree = m => !new Chess(m.after).moves({ verbose: true }).some(x => x.to === m.to);

// Pièces adverses de valeur attaquées en même temps par la pièce qui vient de jouer
function forkTargets(m) {
  const c = new Chess(m.after), t = m.promotion || m.piece, foe = other(m.color);
  if (c.attackers(m.to, foe).length && !c.attackers(m.to, m.color).length) return [];
  return c.board().flat().filter(p => p && p.color === foe && p.type !== 'p' && c.attackers(p.square, m.color).includes(m.to)
    && (p.type === 'k' || V[p.type] > V[t] || (V[p.type] >= 3 && !c.attackers(p.square, foe).length)));
}

const wasAttacked = m => {
  const c = new Chess(m.before), foe = other(m.color), a = c.attackers(m.from, foe);
  if (!a.length || m.piece === 'k' || m.piece === 'p') return false;
  return !c.attackers(m.from, m.color).length || a.some(s => V[c.get(s).type] < V[m.piece]);
};

const mateFor = (ev, col) => (ev && ev.mate != null && ev.mate !== 0 && (col === 'w') === (ev.mate > 0) ? Math.abs(ev.mate) : 0);

// Pourquoi un coup est utile
function merits(m, me, ply) {
  const c = new Chess(m.after), king = me ? 'Le roi adverse' : 'Ton roi';
  if (c.isCheckmate()) return 'C\'est échec et mat : le roi est attaqué et ne peut plus s\'échapper.';
  const gain = exchange(m.before, m), fork = forkTargets(m), check = c.inCheck();
  if (m.promotion) return `Le pion arrivé au bout devient ${un(m.promotion)} : un énorme renfort.`;
  if (gain >= 1) {
    const free = isFree(m);
    return free ? `${cap(un(m.captured))} gagné${fem(m.captured, '', 'e')} : personne ne peut reprendre.`
      : 'L\'échange est rentable : la pièce prise vaut plus que celle qui est rendue.';
  }
  if (fork.length >= 2) return `Double attaque : ${me ? 'ton' : 'son'} ${N[m.piece].n} vise à la fois ${list(fork.map(p => `${pron(p.type)} ${N[p.type].n}`))}. ${me ? 'L\'adversaire ne peut' : 'Tu ne peux'} pas tout sauver.`.replace('ton dame', 'ta dame').replace('ton tour', 'ta tour').replace('son dame', 'sa dame').replace('son tour', 'sa tour');
  if (m.captured) return gain === 0 ? 'Un échange équilibré : chacun perd une pièce de même valeur.' : 'La pièce est offerte pour ouvrir l\'attaque.';
  if (/[kq]/.test(m.flags)) return 'Le roi est à l\'abri derrière ses pions et la tour entre en jeu.';
  if (check) return `${king} est attaqué : il faut répondre tout de suite.`;
  if (wasAttacked(m)) return `${cap(mine(m.piece, me))} était en danger : la voilà en sécurité.`.replace(/(cavalier|fou) était en danger : la voilà/, '$1 était en danger : le voilà');
  const aim = menace(m, me); if (aim) return aim;
  if (ply < 20 && 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8')) return 'Une pièce de plus entre en jeu. Au début, c\'est la priorité.';
  if (ply < 12 && m.piece === 'p' && /^[cdef][45]$/.test(m.to)) return 'Un pion au centre donne de l\'espace aux autres pièces.';
  return null;
}

// Ce que le coup menace de faire ensuite
function menace(m, me) {
  const foe = other(m.color), next = withTurn(m.after, m.color); let c; try { c = new Chess(next); } catch { return null; }
  const mate = c.moves({ verbose: true }).find(x => x.san.endsWith('#'));
  if (mate) return `Menace échec et mat au prochain coup, avec ${mine(mate.piece, me)} en ${mate.to}.`;
  const old = exposed(m.before, foe).map(x => x.sq), x = exposed(m.after, foe).find(t => t.gain >= 2 && !old.includes(t.sq));
  return x ? `Ce coup attaque ${pron(x.type)} ${N[x.type].n} en ${x.sq}. Si personne ne réagit, ${fem(x.type, 'il est perdu', 'elle est perdue')}.` : null;
}
export const reason = (m, ply) => merits(m, true, ply) || 'C\'est le coup qui garde les meilleures chances.';

// Pièce perdue dans la suite calculée par le moteur, si le bilan des échanges est négatif
function lostSoon(m, pv = []) {
  const c = new Chess(m.after); let net = 0, top = null;
  for (const u of pv.slice(0, 7)) {
    let x; try { x = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    if (!x.captured) continue;
    if (x.color === m.color) net += V[x.captured];
    else { net -= V[x.captured]; if (!top || V[x.captured] > V[top]) top = x.captured; }
  }
  return net <= -2 && top && V[top] >= 3 ? top : null;
}

// Raconte la suite calculée jusqu'à la grosse prise ou au mat : « ton fou prend la dame en d8, puis… »
function story(m, pv = [], me) {
  const c = new Chess(m.after), steps = []; let net = m.captured ? V[m.captured] : 0, stop = 0;
  for (const u of pv.slice(0, 6)) {
    let x; try { x = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    const mine = x.color === m.color, mate = c.isCheckmate();
    if (x.captured) net += (mine ? 1 : -1) * V[x.captured];
    steps.push(`${sayMove(x, mine ? me : !me).replace(/^./, l => l.toLowerCase())}${mate ? ', échec et mat' : c.inCheck() ? ' avec échec' : ''}`);
    if (mate) { stop = steps.length; break; }
    if (!mine && x.captured && net <= -2) { stop = steps.length; if (V[x.captured] >= 5) break; }
  }
  return stop > 1 && stop < 6 ? `La suite probable : ${steps.slice(0, stop - 1).join(', ')}, puis ${steps[stop - 1]}.` : null;
}

const mateNow = (fen, c) => { try { return new Chess(withTurn(fen, c)).moves().some(s => s.endsWith('#')); } catch { return false; } };
// Explication d'un coup : { level, what, why, better, betterWhy, cause, threat, danger }
// took : prise réellement subie au coup suivant, quand une pièce a été donnée
export function explain({ m, ply, cls, evB, evA, me, took }) {
  const level = LEVEL_OF[cls], out = { level, what: sayMove(m, me), why: '', cause: null };
  const wrong = !['strong', 'good'].includes(level);
  const foe = other(m.color), P = me ? { n: 'L\'adversaire', o: 'l\'adversaire' } : { n: 'Tu', o: 'tu' };
  const can = me ? 'peut' : 'peux';
  const best = wrong && evB?.best ? toMove(m.before, evB.best) : null;
  const reply = took || (evA?.pv?.[0] ? toMove(m.after, evA.pv[0]) : null);
  const hadMate = mateFor(evB, m.color), foeMate = mateFor(evA, foe), foeMateBefore = mateFor(evB, foe);

  if (!wrong) {
    const after = m.color === 'w' ? evA.wp : 100 - evA.wp;
    if (after < 8 && (foeMate || exchange(m.before, m) <= 0)) { out.why = 'La partie est déjà presque perdue : ce coup n\'y change plus grand-chose.'; return out; }
    const parry = !new Chess(m.before).inCheck() && !m.san.endsWith('#') && mateNow(m.before, foe) && !mateNow(m.after, foe);
    out.why = parry ? `Ce coup empêche l'échec et mat ${me ? 'qui te menaçait' : 'que tu préparais'}.` : merits(m, me, ply) || (cls === 'great' ? 'C\'était le seul coup vraiment bon dans cette position.' : cls === 'brilliant' ? 'Un sacrifice qui rapporte plus qu\'il ne coûte.' : 'Un coup sûr, qui ne change pas l\'équilibre de la partie.');
    if (cls === 'brilliant' && !new Chess(m.after).isCheckmate()) out.why = 'Un sacrifice : une pièce est offerte, mais la suite rapporte davantage.';
    return out;
  }

  const loss = reply?.captured ? exchange(m.after, reply) : 0;
  // La pièce prise se paie-t-elle ailleurs au coup d'après ?
  const back = !took && evA?.pv?.[1] && reply ? toMove(reply.after, evA.pv[1]) : null;
  if (foeMate && (!foeMateBefore || foeMate === 1) && !took) {
    out.cause = 'mate';
    out.why = foeMate === 1 ? `${P.n} ${can} faire échec et mat au prochain coup.` : `${P.n} ${can} maintenant forcer l'échec et mat en ${foeMate} coups.`;
    if (reply) out.threat = { from: reply.from, to: reply.to };
    out.danger = new Chess(m.after).board().flat().find(p => p?.type === 'k' && p.color === m.color)?.square;
  } else if (!took && hadMate && (hadMate === 1 || !mateFor(evA, m.color))) {
    out.cause = 'missedMate';
    out.why = hadMate === 1 ? `${me ? 'Tu pouvais' : 'L\'adversaire pouvait'} faire échec et mat tout de suite.` : `${me ? 'Tu avais' : 'L\'adversaire avait'} un échec et mat en ${hadMate} coups.`;
  } else if (loss >= 2 || (loss === 1 && level !== 'awful')) {
    out.cause = 'hanging';
    const t = reply.captured, moved = reply.to === m.to, safe = isFree(reply);
    const thing = mine(t, me), le = P.n === 'Tu' ? 'tu peux' : 'l\'adversaire peut';
    const old = !moved && exposed(m.before, m.color).some(x => x.sq === reply.to);
    out.why = old ? `${cap(thing)} en ${reply.to} était déjà ${fem(t, 'attaqué', 'attaquée')}, et ce coup ne ${pron(t)} met pas à l'abri : ${le} ${pron(t)} prendre avec ${mine(reply.piece, !me)}.`
      : `${cap(thing)} en ${reply.to} n'est pas en sécurité${moved ? ' sur cette case' : ''} : ${le} ${pron(t)} prendre avec ${mine(reply.piece, !me)}${back?.captured && V[back.captured] >= 3 ? '' : safe ? ', sans rien perdre' : ' et y gagner'}.`;
    if (old) out.cause = 'ignored';
    out.threat = { from: reply.from, to: reply.to }; out.danger = reply.to;
  } else if (reply && forkTargets(reply).length >= 2) {
    out.cause = 'fork';
    const f = forkTargets(reply);
    out.why = `${P.n} ${can} attaquer deux pièces d'un coup : ${list(f.map(p => mine(p.type, me)))}. Impossible de tout sauver.`;
    out.threat = { from: reply.from, to: reply.to };
  } else if (best?.captured && m.captured && best.to === m.to && best.piece !== m.piece) {
    out.cause = 'wrongPiece';
    out.why = `La cible était bonne, mais pas la pièce : il fallait prendre avec ${mine(best.piece, me)}, pas avec ${mine(m.piece, me)}.`;
  } else if (best?.captured && exchange(m.before, best) >= 1) {
    out.cause = 'missedCapture';
    out.why = `${me ? 'Tu pouvais' : 'L\'adversaire pouvait'} prendre ${pron(best.captured)} ${N[best.captured].n} en ${best.to} et y gagner.`;
  } else if (loss < 2 && lostSoon(m, evA.pv)) {
    out.cause = 'hanging';
    out.why = `Ce coup coûte ${mine(lostSoon(m, evA.pv), me)}, un peu plus tard.`;
  } else {
    out.cause = 'quiet';
    const r = reply && merits(reply, !me, ply + 1);
    out.why = `${level === 'small' ? 'Rien de grave, mais ce coup' : 'Ce coup'} laisse une bonne réponse à ${me ? 'l\'adversaire' : 'toi'}${reply ? ` : ${sayMove(reply, !me).replace(/^./, x => x.toLowerCase())}. ${r || ''}` : '.'}`.replace('réponse à toi', 'réponse pour toi').trim();
    if (reply) out.threat = { from: reply.from, to: reply.to };
  }

  if (!took && !(foeMate === 1) && out.cause !== 'missedMate') out.story = story(m, evA?.pv, me);
  if (best && best.lan !== m.lan) {
    out.better = sayMove(best, me);
    out.betterWhy = out.cause === 'missedMate' && hadMate > 1 ? 'C\'est le premier pas vers l\'échec et mat.'
      : merits(best, me, ply) || (out.cause === 'hanging' ? 'La pièce menacée est protégée ou écartée.' : out.cause === 'mate' ? 'Cela évite l\'échec et mat.' : 'C\'est le coup qui garde les meilleures chances.');
    if (['hanging', 'ignored'].includes(out.cause) && !merits(best, me, ply)) out.betterWhy = 'Cela évite de perdre du matériel.';
    // Prise gagnante sur la case, mais rendue ailleurs aussitôt
    const pay = best.captured && evB.pv?.[1] ? toMove(best.after, evB.pv[1]) : null;
    if (pay?.captured && pay.to !== best.to && V[pay.captured] >= 3) out.betterWhy = `${me ? 'L\'adversaire se rattrape' : 'Tu te rattrapes'} en ${pay.to}, mais ${me ? 'tu t\'en sors' : 'il s\'en sort'} bien mieux que dans la partie.`;
  }
  return out;
}

// Une pièce donnée reste une erreur, même dans une partie déjà mal engagée
export function flagGifts(A, h) {
  h.forEach((m, i) => {
    const r = h[i + 1], c = A.cls[i]; if (!r?.captured || !['best', 'excellent', 'good', 'inaccuracy'].includes(c.cls) || A.evals[i].best === m.lan) return;
    const net = exchange(m.after, r) - (m.captured ? V[m.captured] : 0), after = m.color === 'w' ? A.evals[i + 1].wp : 100 - A.evals[i + 1].wp;
    if (net < 2 || after > 45) return;
    A.counts[m.color][c.cls]--; c.cls = net >= 5 ? 'blunder' : 'mistake'; c.took = r; c.gift = net * 4;
    A.counts[m.color][c.cls] = (A.counts[m.color][c.cls] || 0) + 1;
  });
}

// Qui mène, dit simplement. wp : chances des blancs (0 à 100)
export function standing(ev, my) {
  if (!ev) return { text: 'Calcul en cours…', wp: 50 };
  const wp = my === 'w' ? ev.wp : 100 - ev.wp;
  if (ev.mate === 0) return { wp, text: wp > 50 ? 'Tu as gagné par échec et mat' : 'Échec et mat pour l\'adversaire' };
  const text = wp >= 93 ? 'Tu es en train de gagner' : wp >= 72 ? 'Tu as un net avantage' : wp >= 57 ? 'Tu es un peu mieux'
    : wp > 43 ? 'La partie est équilibrée' : wp > 28 ? 'L\'adversaire est un peu mieux' : wp > 7 ? 'L\'adversaire a un net avantage' : 'L\'adversaire est en train de gagner';
  return { wp, text };
}

const TIPS = {
  wrongPiece: 'Quand plusieurs pièces peuvent prendre, compare : laquelle risques-tu de perdre ensuite ?',
  ignored: 'Quand l\'adversaire attaque une de tes pièces, occupe-t\'en avant de lancer ton propre plan.',
  hanging: 'Avant de lâcher ta pièce, demande-toi : « peut-on me la prendre ? ». Regarde aussi celles que tu laisses derrière.',
  mate: 'À chaque coup adverse, vérifie d\'abord ton roi : est-il menacé, et a-t-il une case pour fuir ?',
  missedMate: 'Quand le roi adverse est coincé, cherche d\'abord les coups qui font échec.',
  missedCapture: 'Avant de jouer, fais le tour des pièces adverses : y en a-t-il une que personne ne protège ?',
  fork: 'Méfie-toi du cavalier et de la dame : ils peuvent attaquer deux pièces à la fois.',
  quiet: 'Quand tu ne sais pas quoi jouer, améliore ta pièce la moins active.'
};

// Bilan : phrase d'ouverture, moments clés et conseil
export function summary(A, h, my, result) {
  const info = h.map((m, i) => ({ i, m, me: m.color === my, c: A.cls[i], x: explain({ m, ply: i, cls: A.cls[i].cls, evB: A.evals[i], evA: A.evals[i + 1], me: m.color === my, took: A.cls[i].took }) }));
  const weight = k => Math.max(k.c.loss, k.c.gift || 0) + (k.me ? 5 : 0);
  const mineAll = info.filter(k => k.me), bad = mineAll.filter(k => ['bad', 'awful', 'missed'].includes(k.x.level));
  const good = mineAll.filter(k => ['strong', 'good'].includes(k.x.level)).length;
  const moments = info.filter(k => k.c.loss >= 10 || k.c.took).sort((a, b) => weight(b) - weight(a)).slice(0, 4).sort((a, b) => a.i - b.i);
  const tally = {};
  for (const k of bad) tally[k.x.cause] = (tally[k.x.cause] || 0) + weight(k);
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
  const acc = Math.min(A.acc[my] ?? 0, bad.some(k => k.x.level === 'awful') ? 77 : 100);
  const title = !mineAll.length ? 'Partie trop courte' : acc >= 90 ? 'Très belle partie' : acc >= 78 ? 'Bonne partie' : acc >= 62 && result !== other(my) ? 'Partie mouvementée' : 'Une partie pour apprendre';
  const text = !mineAll.length ? 'Tu n\'as pas encore joué de coup.'
    : `${good} bon${good > 1 ? 's' : ''} coup${good > 1 ? 's' : ''} sur ${mineAll.length}${bad.length ? `, et ${plural(bad.length, 'erreur')} à revoir` : ', sans erreur marquante'}.`;
  return { title, text, moments, tip: top ? TIPS[top] : result === my ? 'Tu as gardé tes pièces en sécurité. Essaie un adversaire un peu plus fort.' : null };
}

// ---------- Coach pendant la partie ----------
const withTurn = (fen, c) => { const f = fen.split(' '); if (f[1] !== c) { f[1] = c; f[3] = '-'; } return f.join(' '); };

// Pièces d'un camp que l'autre peut prendre en y gagnant
export function exposed(fen, color) {
  const best = {};
  try {
    const f = withTurn(fen, other(color));
    for (const m of new Chess(f).moves({ verbose: true })) {
      if (!m.captured) continue;
      const gain = exchange(f, m);
      if (gain >= 1 && gain > (best[m.to]?.gain || 0)) best[m.to] = { sq: m.to, type: m.captured, from: m.from, by: m.piece, gain };
    }
  } catch { /* position illisible une fois le trait inversé */ }
  return Object.values(best).sort((a, b) => b.gain - a.gain);
}

// Avertissement avant une gaffe évidente, sans moteur
export function warning(fen, mv) {
  let m; try { m = new Chess(fen).move(mv); } catch { return null; }
  const c = new Chess(m.after);
  if (c.isGameOver()) return null;
  const mate = c.moves({ verbose: true }).find(x => x.san.endsWith('#'));
  if (mate) return { text: 'Après ce coup, l\'adversaire peut faire échec et mat.', threat: { from: mate.from, to: mate.to } };
  const x = exposed(m.after, m.color)[0];
  if (!x || x.gain - (m.captured ? V[m.captured] : 0) < 2) return null;
  return { text: `${cap(mine(x.type, true))} en ${x.sq} pourrait être ${fem(x.type, 'pris', 'prise')} par ${un(x.by)}.`, threat: { from: x.from, to: x.sq } };
}

// Trois indices, du plus vague au plus précis
export function hintText(fen, uci, level) {
  const m = toMove(fen, uci); if (!m) return '';
  if (level === 2) return `Regarde ${mine(m.piece, true)} en ${m.from}.`;
  if (level >= 3) return `${sayMove(m, true)}. ${merits(m, true, 30) || ''}`.trim();
  const c = new Chess(m.after);
  if (c.isCheckmate()) return 'Il y a un échec et mat à trouver.';
  if (m.promotion) return 'Un de tes pions touche au but.';
  if (exchange(m.before, m) >= 1) return 'Une pièce adverse est bonne à prendre.';
  if (forkTargets(m).length >= 2) return 'Tu peux attaquer deux pièces à la fois.';
  if (/[kq]/.test(m.flags)) return 'Pense à la sécurité de ton roi.';
  if (wasAttacked(m)) return 'Une de tes pièces est en danger. Laquelle ?';
  if (m.captured) return 'Un échange est intéressant ici.';
  if (c.inCheck()) return 'Un échec au roi peut te rendre service.';
  if ('nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8')) return 'Fais entrer une nouvelle pièce en jeu.';
  return m.piece === 'p' ? 'Un pion peut gagner de la place.' : 'Une de tes pièces serait mieux placée ailleurs.';
}

// Pourquoi un coup est refusé
const RULE = {
  p: 'Le pion avance tout droit et prend en diagonale.', n: 'Le cavalier se déplace en L : deux cases, puis une sur le côté.',
  b: 'Le fou se déplace en diagonale, sans sauter les autres pièces.', r: 'La tour avance en ligne droite, sans sauter les autres pièces.',
  q: 'La dame va tout droit ou en diagonale, sans sauter les autres pièces.', k: 'Le roi avance d\'une seule case, jamais vers une case attaquée.'
};
export function whyNot(fen, from, to) {
  const c = new Chess(fen), p = c.get(from); if (!p) return '';
  if (c.inCheck()) return 'Ton roi est en échec : mets-le d\'abord à l\'abri.';
  if (p.type !== 'p' && p.type !== 'k' && c.attackers(to, p.color).includes(from)) return 'Impossible : ce coup laisserait ton roi en échec.';
  return RULE[p.type];
}
