import { Chess } from '../lib/chess.js';
import { Board } from './board.js?v=10';
import { Engine, botMove } from './engine.js?v=10';
import { analyseGame, evalPosition, classifyMove, CLASSES, evalText } from './analysis.js?v=10';
import { play, sound, unlockAudio } from './sound.js?v=10';
import { Online } from './online.js?v=10';
import { CATS, catOf, newRating, update as glicko, shown, placed, PLACEMENT } from './rating.js?v=10';
import { confetti, shake } from './fx.js?v=10';
import { createPuzzles, currentStreak } from './puzzles.js?v=10';
import { detect, speak, callouts } from './callout.js?v=10';
import { ic, pieceImg } from './ui.js?v=10';
import { WORLDS, applyWorld, worldPreview } from './worlds.js?v=10';
import { createLearn, noteErrors } from './learn.js?v=10';
import { LEVELS, levelOf, explain, sayMove, standing, summary, exposed, warning, hintText, whyNot } from './coach.js?v=10';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanName = n => String(n || 'Ami').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16) || 'Ami';
const other = c => (c === 'w' ? 'b' : 'w');

// ---------- Données ----------
const BOTS = [
  { name: 'Pousse', elo: 400, level: 'Pour débuter', desc: 'Découvre les règles et laisse souvent traîner ses pièces.' },
  { name: 'Lucie', elo: 700, level: 'Très facile', desc: 'Joue pour le plaisir, sans trop calculer.' },
  { name: 'Marc', elo: 1000, level: 'Facile', desc: 'Débutant motivé qui voit les prises simples.' },
  { name: 'Inès', elo: 1200, level: 'Moyen', desc: 'Connaît ses ouvertures et punit les oublis.' },
  { name: 'Karim', elo: 1500, level: 'Solide', desc: 'Joueur de club, il ne donne rien.' },
  { name: 'Sofia', elo: 1800, level: 'Fort', desc: 'Joueuse confirmée, elle prépare ses attaques.' },
  { name: 'Viktor', elo: 2100, level: 'Très fort', desc: 'Candidat maître, patient et précis.' },
  { name: 'Alex', elo: 2500, level: 'Maître', desc: 'Niveau maître. Chaque erreur se paie.' },
  { name: 'Titan', elo: 3200, level: 'Imbattable', desc: 'Le moteur à pleine puissance. Bon courage.' }
];
const TCS = [
  { id: '0', label: '∞', sub: 'Sans limite', base: 0, inc: 0 },
  { id: '1+0', label: '1 min', sub: 'Éclair', base: 60, inc: 0 },
  { id: '3+2', label: '3 min', sub: '+2 s/coup', base: 180, inc: 2 },
  { id: '5+0', label: '5 min', sub: 'Vite', base: 300, inc: 0 },
  { id: '10+0', label: '10 min', sub: 'Tranquille', base: 600, inc: 0 },
  { id: '15+10', label: '15 min', sub: '+10 s/coup', base: 900, inc: 10 }
];
const COLORS = [{ id: 'w', label: `${pieceImg('k', 'w')} Blancs` }, { id: 'r', label: `<i class="half" aria-hidden="true"></i> Au hasard` }, { id: 'b', label: `${pieceImg('k', 'b')} Noirs` }];
const BOT_PIECE = ['p', 'p', 'n', 'n', 'b', 'r', 'q', 'q', 'k'];
const medal = i => `<span class="medal">${pieceImg(BOT_PIECE[i], 'w')}</span>`;
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const THEMES = [['auto', 'De l\'univers'], ['bronze', 'Bronze', '#e9dcc3', '#a88a62'], ['bois', 'Noyer', '#f0d9b5', '#946f51'], ['nuit', 'Nuit', '#cfcbc1', '#56606f'], ['marbre', 'Marbre', '#ebe8e1', '#a19c92'], ['vert', 'Jade', '#eeeed2', '#6f8f5c'], ['bleu', 'Ardoise', '#dee3e6', '#788fa0'], ['rubis', 'Rubis', '#f1e2de', '#a4535b']];
const ACCENTS = [['Laiton', '#b8975a'], ['Or', '#d4af37'], ['Champagne', '#e8cf9a'], ['Rubis', '#e0245e'], ['Grenat', '#b4233c'], ['Émeraude', '#2fbf71'], ['Saphir', '#3b82f6'], ['Améthyste', '#9b6bdf'], ['Cuivre', '#c8784a'], ['Platine', '#cfd6de']];

const store = (() => {
  const KEY = 'echecs.v1';
  let d = {};
  try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  if (Object.keys(d).length) d.welcomed ??= true;
  d = { name: 'Joueur', elo: 1000, games: 0, w: 0, d: 0, l: 0, tc: '10+0', color: 'w', theme: 'auto', sound: true, ...d };
  if (!d.ratings) { // migration de l'ancien Elo simple vers Glicko-2
    d.ratings = {};
    for (const k of Object.keys(CATS)) d.ratings[k] = k === 'puzzle' ? newRating(1000) : newRating(d.elo, d.games ? 180 : 250);
  }
  for (const k of Object.keys(CATS)) d.ratings[k] ||= newRating(1000);
  d.daily ||= { last: null, streak: 0, best: 0, done: {} };
  d.best ||= {};
  d.prefs = { accent: 'auto', anim: true, fx: true, voice: true, callouts: true, pieces: 'world', expert: false, coach: false, v3d: false, irl: false, ...(d.prefs || {}) };
  if (!WORLDS[d.prefs.world]) { // passage aux univers : les anciens réglages par défaut suivent l'univers choisi
    d.prefs.world = 'blocs';
    if (d.theme === 'bronze') d.theme = 'auto';
    if (!d.prefs.accent || ['#b8975a', '#d4af37'].includes(d.prefs.accent)) d.prefs.accent = 'auto';
  }
  return { d, save() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} } };
})();
store.save();
sound.enabled = store.d.sound;

const engine = new Engine();
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const board = new Board($('#board'), { onMove: mv => { if (G?.retry) tryBetter(mv); else if (canPlay()) userMove(mv); }, coordsOut: true });
let G = null;        // partie en cours
let online = null;   // connexion ami
let hostLink = '';

// ---------- Utilitaires ----------
const frSan = s => s.replace(/[KQRBN]/g, m => ({ K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' }[m]));
const uciToSan = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return uci; } };
const hist = () => G.chess.history({ verbose: true });
const fenAt = p => (p === 0 ? G.startFen : hist()[p - 1].after);
const tcOf = id => TCS.find(t => t.id === id) || TCS[4];
const pickColor = () => (store.d.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : store.d.color);

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms);
}
let lastFocus = null;
function modal(html) {
  if ($('#modal').classList.contains('hidden')) lastFocus = document.activeElement;
  $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden');
  requestAnimationFrame(() => $('#modalBox').querySelector('button, a, input')?.focus({ preventScroll: true }));
}
function closeModal() {
  if ($('#modal').classList.contains('hidden')) return;
  $('#modal').classList.add('hidden');
  try { lastFocus?.focus?.({ preventScroll: true }); } catch {}
}
const modalDismissable = () => G?.over || puzzles.active || !!$('#modalBox .settings-modal');
const srSay = t => { const el = $('#srLive'); if (el) { el.textContent = ''; setTimeout(() => { el.textContent = t; }, 30); } };
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
  document.body.dataset.screen = id;
  apply3d();
  // Bouton retour du téléphone : une entrée d'historique pour quitter la partie / les problèmes
  if (id !== 'home' && history.state?.s !== 'sub') history.pushState({ s: 'sub' }, '');
  window.scrollTo(0, 0);
}
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const accent = () => cssVar('--acc-txt');
// La 3D n'est chargée que pour l'écran affiché
async function apply3d() {
  const lesson = document.body.dataset.screen === 'learn' && learn.state?.real, on = lesson ? learn.real && !apply3d.off : store.d.prefs.v3d, cur = { game: board, puzzle: puzzles.board, learn: learn.board }[document.body.dataset.screen];
  for (const b of [board, puzzles.board, learn.board]) if (b !== cur || !on) b.set3d(false);
  $('#btn3d').setAttribute('aria-pressed', store.d.prefs.v3d); renderCamera();
  if (!on || !cur) return;
  try { await cur.set3d(true); }
  catch (e) { console.error(e); apply3d.off = true; store.d.prefs.v3d = false; store.save(); apply3d(); toast('La vue 3D n\'est pas disponible sur cet appareil.'); }
}
function renderCamera() {
  const b = document.querySelector('.view-btn'); b.classList.toggle('hidden', !store.d.prefs.v3d); b.textContent = board.topView ? 'Vue assise' : 'Vue de dessus';
}
function applyTheme() {
  const P = store.d.prefs, b = document.body, st = document.documentElement.style;
  applyWorld(P.world, P.pieces);
  b.dataset.theme = store.d.theme;
  if (P.accent === 'auto') { st.removeProperty('--acc'); st.removeProperty('--acc-ink'); }
  else {
    const rgb = hexRgb(P.accent);
    st.setProperty('--acc', P.accent);
    st.setProperty('--acc-ink', (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 > 0.5 ? '#14101c' : '#ffffff');
  }
  b.classList.toggle('no-anim', !P.anim); b.classList.toggle('no-fx', !P.fx);
  sound.enabled = store.d.sound; callouts.voice = P.voice; callouts.visual = P.callouts;
}
function announce(m, chess, bd) {
  const co = detect(m, chess); if (!co) return;
  if (store.d.prefs.callouts) bd.callout(co.text, co.icon);
  speak(co.say);
  srSay(co.text);
}
function fmtClock(ms) {
  ms = Math.max(0, ms);
  const s = ms / 1000;
  if (s < 10) return `0:0${(Math.floor(s * 10) / 10).toFixed(1)}`;
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}
const curCat = () => catOf(tcOf(store.d.tc));
const rtxt = p => (placed(p) ? String(shown(p)) : 'à venir');
board.scene = true;
board.onClock = () => pressClock();
board.on3d = () => board.v3.setClock(sceneClock());
board.onHeld = sq => { G.slips = (G.slips || 0) + 1; toast(`Pièce touchée, pièce jouée : tu dois jouer celle en ${sq}.`); };
board.onIllegal = (a, b) => toast(whyNot(G.retry ? G.retry.base : G.chess.fen(), a, b), 3200);

// ---------- Accueil ----------
function renderHome() {
  const d = store.d;
  const cr = d.ratings[curCat()];
  $('#eloChip').innerHTML = `${ic(CATS[curCat()].icon)}<span>${rtxt(cr)}</span>`;
  $('#eloChip').classList.toggle('hidden', !placed(cr));
  $('#eloChip').title = `Classement ${CATS[curCat()].label}`;
  $('#btnSound').innerHTML = ic(d.sound ? 'volume-2' : 'volume-x');
  $('#btnSound').setAttribute('aria-label', d.sound ? 'Couper le son' : 'Activer le son');
  const tab = d.tab || 'play';
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== tab));
  document.querySelectorAll('.tabbar [data-v]').forEach(b => { const on = b.dataset.v === tab; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#meAvatar').textContent = d.name[0]?.toUpperCase() || '?';
  if (document.activeElement !== $('#nameInput')) $('#nameInput').value = d.name;
  $('#eloBig').textContent = placed(cr) ? rtxt(cr) : '';
  $('#eloCat').textContent = placed(cr) ? CATS[curCat()].label : '';
  renderHistory();
  $('#ratings').innerHTML = Object.keys(CATS).map(k => `<div class="rtile ${k === curCat() ? 'on' : ''}"><span>${ic(CATS[k].icon)} ${CATS[k].label}</span><b>${placed(d.ratings[k]) ? rtxt(d.ratings[k]) : `<small>${d.ratings[k].n} sur ${PLACEMENT} avant ton classement</small>`}</b></div>`).join('');
  const st = currentStreak(d.daily), doneToday = d.daily.done[todayKey()];
  $('#dailyCard').innerHTML = `<div class="daily-text"><span class="daily-day">${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      <h2>Problème du jour</h2><p class="muted">${doneToday ? 'Fait. Le prochain arrive demain.' : 'Le même pour tout le monde. Réussis-le pour prolonger ta série.'}</p></div>
    <div class="daily-side"><span class="streak">${ic('flame')}<b>${st}</b><small>${st > 1 ? 'jours de suite' : 'jour de suite'}</small></span>
      <button class="btn primary" data-act="pz" data-mode="daily">${doneToday ? 'Revoir' : 'Résoudre'}</button></div>`;
  $('#pzModes').innerHTML = [
    ['rated', 'target', 'Entraînement', placed(d.ratings.puzzle) ? `Problèmes à ton niveau, classement ${rtxt(d.ratings.puzzle)}` : 'Des problèmes qui s\'adaptent à ton niveau'],
    ['survival', 'heart', 'Survie', `De plus en plus durs, 3 vies. Record : ${d.best.survival || 0}`],
    ['chrono', 'timer', 'Contre-la-montre', `Un maximum en 3 minutes. Record : ${d.best.chrono || 0}`]
  ].map(([m, i, t, s]) => `<button class="pzmode" data-act="pz" data-mode="${m}"><span class="pzi">${ic(i)}</span><span class="pzt"><b>${t}</b><small>${s}</small></span>${ic('chevron-right', 'go')}</button>`).join('');
  $('#stats').innerHTML = `<span class="w">${plural(d.w, 'victoire')}</span>, <span class="d">${plural(d.d, 'nulle')}</span>, <span class="l">${plural(d.l, 'défaite')}</span> en parties classées`;
  document.querySelectorAll('[data-fill="tc"]').forEach(el => { el.innerHTML = TCS.map(t => `<button class="chip-btn ${d.tc === t.id ? 'on' : ''}" data-act="tc" data-v="${t.id}" aria-pressed="${d.tc === t.id}"><b>${t.label}</b><small>${t.sub}</small></button>`).join(''); });
  document.querySelectorAll('[data-fill="color"]').forEach(el => { el.innerHTML = COLORS.map(c => `<button class="chip-btn ${d.color === c.id ? 'on' : ''}" data-act="color" data-v="${c.id}" aria-pressed="${d.color === c.id}">${c.label}</button>`).join(''); });
  learn.home(); renderModes(); renderResume();
  const hr = new Date().getHours();
  $('#greet').textContent = `${hr >= 18 || hr < 5 ? 'Bonsoir' : 'Bonjour'},`;
  const bi = Math.min(BOTS.length - 1, d.bot ?? 2), sel = BOTS[bi];
  $('#botGrid').innerHTML = BOTS.map((b, i) => `<button class="bot ${i === bi ? 'on' : ''}" data-act="pickBot" data-i="${i}" aria-pressed="${i === bi}">
      ${pieceImg(BOT_PIECE[i], 'w')}<b>${b.name}</b><small>${b.level}</small></button>`).join('');
  const op = $('#oppPiece');
  if (op.dataset.i !== String(bi)) { op.innerHTML = pieceImg(BOT_PIECE[bi], 'w', op.dataset.i ? 'in' : ''); op.dataset.i = bi; }
  $('#oppName').textContent = sel.name;
  $('#oppDesc').textContent = `${sel.desc} Niveau ${sel.elo}${placed(cr) ? `, le tien est de ${rtxt(cr)}` : ''}.`;
  $('#startBtn').textContent = `Jouer contre ${sel.name}`;
  $('#worldRow').innerHTML = worldButtons();
  drawSpark();
}
const MODES = [
  ['coach', 'shield', 'Avec le coach', 'Il prévient avant une gaffe. Hors classement.'],
  ['v3d', 'box', 'Plateau réel', 'En 3D, vu de ta chaise.'],
  ['irl', 'timer', 'Comme en club', 'Aucune aide, pièce touchée pièce jouée, pendule et feuille à remplir.']
];
function renderModes() {
  const P = store.d.prefs;
  $('#modeNote').textContent = MODES.filter(([k]) => P[k]).map(([, , t, s]) => `${t} : ${s[0].toLowerCase()}${s.slice(1)}`).join(' ') || 'Choisis une aide ou un défi, ou aucun des trois.';
  $('#modeRow').innerHTML = MODES.map(([k, i, t, s]) => `<button class="mode ${P[k] ? 'on' : ''}" data-act="mode" data-v="${k}" aria-pressed="${!!P[k]}">${ic(i)}<span><b>${t}</b><small>${s}</small></span></button>`).join('');
}
// ---------- Partie en cours, gardée si la page se ferme ----------
function saveGame() {
  if (!G || G.mode !== 'bot' || G.over) return;
  const n = G.chess.history().length;
  if (G.clockRunning && G.tc.base) { const now = performance.now(); G.clock[clockSide()] -= now - G.lastTick; G.lastTick = now; }
  store.d.saved = n ? { moves: hist().map(m => m.lan), bot: BOTS.indexOf(G.bot), my: G.myColor, tc: G.tcId, clock: { ...G.clock }, coached: G.coached, irl: G.irl, pending: G.pending, sheet: G.sheet } : null;
  store.save();
}
function dropSaved() { if (store.d.saved) { store.d.saved = null; store.save(); } }
function renderResume() {
  const s = store.d.saved, el = $('#resume'), ok = s && BOTS[s.bot] && !G;
  el.classList.toggle('hidden', !ok); if (!ok) return;
  el.innerHTML = `<p><b>Partie en cours contre ${BOTS[s.bot].name}</b>, ${plural(Math.ceil(s.moves.length / 2), 'coup')} joué${s.moves.length > 2 ? 's' : ''}.</p><div class="btn-row"><button class="btn dark" data-act="resume">Reprendre</button><button class="btn ghost" data-act="forget">Oublier</button></div>`;
}
function renderHistory() {
  const H = store.d.history || [], el = $('#history');
  el.innerHTML = `<h2>Mes parties</h2>${H.length ? `<div class="hist-list">${H.slice(0, store.d.allGames ? 30 : 5).map((g, i) => { const r = g.res === 'draw' ? ['Nulle', 'mid'] : g.res === g.my ? ['Victoire', 'good'] : ['Défaite', 'bad']; return `<button class="hist" data-act="past" data-i="${i}">${pieceImg('k', g.my)}<span><b>${r[0]} contre ${esc(g.opp)}</b><small>${new Date(g.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, ${esc(g.why)}</small></span><span class="hist-go">Revoir</span></button>`; }).join('')}</div>${H.length > 5 && !store.d.allGames ? '<button class="btn sm" data-act="allGames">Voir plus de parties</button>' : ''}` : '<p>Tes parties terminées s\'affichent ici, prêtes à être revues.</p>'}`;
}
function openPast(i) {
  const g = store.d.history?.[i]; if (!g) return;
  newGame({ mode: 'past', opp: { name: g.opp }, myColor: g.my, tc: tcOf('0'), resume: { moves: g.moves.split(' '), clock: {} } });
  Object.assign(G, { over: true, result: g.res, reason: g.why });
  startAnalysis();
}
// ---------- Première visite ----------
const START = {
  zero: { bot: 0, tc: '0', coach: true, tab: 'learn' }, bases: { bot: 1, tc: '0', coach: true, tab: 'play' }, joueur: { bot: 3, tc: '10+0', coach: false, tab: 'play' }
};
function welcome() {
  modal(`<h2>Tu sais jouer aux échecs ?</h2><p>On prépare le jeu pour toi. Tout reste modifiable.</p><div class="btn-col">
    <button class="btn" data-act="level" data-v="zero">Non, je pars de zéro</button>
    <button class="btn" data-act="level" data-v="bases">Je connais les règles</button>
    <button class="btn" data-act="level" data-v="joueur">Oui, je joue souvent</button></div>`);
}
function setLevel(v) {
  const s = START[v], d = store.d; closeModal();
  Object.assign(d, { bot: s.bot, tc: s.tc, tab: s.tab, welcomed: true }); d.prefs.coach = s.coach;
  if (!d.ratings.puzzle.n) d.ratings.puzzle = newRating({ zero: 450, bases: 650, joueur: 1100 }[v]);
  store.save(); renderHome();
  if (v === 'zero') modal(`<h2>Le but du jeu</h2><p>Piéger le roi adverse : l'attaquer sans qu'il puisse s'échapper. C'est l'échec et mat.</p>
    <ol class="path"><li><b>Les pièces</b>, une par une, avec des mini-défis</li><li><b>Les règles</b> : échec, mat et coups spéciaux</li><li><b>Ta première partie</b> contre Pousse, avec le coach</li></ol>
    <button class="btn primary wide" data-act="startSchool">Commencer par la tour</button>`);
}
function resumeGame() {
  const s = store.d.saved, bot = s && BOTS[s.bot]; if (!bot) return;
  newGame({ mode: 'bot', bot, myColor: s.my, opp: { name: bot.name, elo: bot.elo }, tc: tcOf(s.tc), resume: s });
}
const worldButtons = () => Object.entries(WORLDS).map(([k, w]) => `<button class="world-btn ${store.d.prefs.world === k ? 'on' : ''}" data-act="world" data-v="${k}" aria-pressed="${store.d.prefs.world === k}">${worldPreview(k)}<span><b>${w.label}</b></span></button>`).join('');
function drawSpark() {
  const cv = $('#eloSpark'), h = store.d.ratings[curCat()].hist;
  cv.classList.toggle('empty', h.length < 2);
  const w = cv.clientWidth || 200, H = 40, dpr = devicePixelRatio || 1;
  cv.width = w * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, w, H);
  if (h.length < 2) return;
  const mn = Math.min(...h) - 10, mx = Math.max(...h) + 10;
  x.strokeStyle = accent(); x.lineWidth = 2; x.beginPath();
  h.forEach((v, i) => { const px = i / (h.length - 1) * (w - 4) + 2, py = H - 4 - (v - mn) / (mx - mn) * (H - 8); i ? x.lineTo(px, py) : x.moveTo(px, py); });
  x.stroke();
}

// ---------- Partie ----------
function newGame(o) {
  closeModal();
  const tc = o.tc || tcOf(store.d.tc);
  const c = new Chess();
  G = {
    id: Math.random(), mode: o.mode, bot: o.bot || null, opp: o.opp, myColor: o.myColor,
    chess: c, startFen: c.fen(), tc: { base: tc.base, inc: tc.inc, label: tc.label },
    clock: { w: tc.base * 1000, b: tc.base * 1000 }, clockRunning: false, lastTick: 0,
    over: false, result: null, reason: '', viewPly: 0, analysis: null, analysing: false,
    tcId: tc.id, coached: o.mode === 'bot' && (o.resume ? !!o.resume.coached : store.d.prefs.coach), irl: o.mode === 'bot' && (o.resume ? !!o.resume.irl : store.d.prefs.irl),
    pending: false, vision: false, hint: null,
    rated: o.mode === 'bot', cat: catOf(tc), thinking: false, eloDelta: null, connected: o.mode === 'online'
  };
  if (G.coached) G.rated = false;
  if (o.resume) {
    for (const u of o.resume.moves) { try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } }
    Object.assign(G.clock, o.resume.clock); G.viewPly = c.history().length; G.clockRunning = !!tc.base; G.lastTick = performance.now(); G.pending = !!o.resume.pending; G.sheet = o.resume.sheet;
  } else dropSaved();
  board.setMarks([]); board.setOrientation(G.myColor);
  board.setPosition(G.startFen, {});
  showScreen('game');
  play('start');
  render();
  if (G.mode === 'bot') {
    engine.newGame().catch(engineError);
    if (!c.isGameOver() && c.turn() !== G.myColor && !G.pending) scheduleBot();
  }
}

function startBot(i) {
  const bot = BOTS[i];
  newGame({ mode: 'bot', bot, myColor: pickColor(), opp: { name: bot.name, elo: bot.elo, color: bot.color } });
}

function canPlay() {
  return G && !G.over && G.viewPly === G.chess.history().length && G.chess.turn() === G.myColor && (G.mode !== 'online' || G.connected);
}

// Filet de sécurité : avec le coach, une gaffe évidente demande confirmation
async function userMove(mv) {
  const g = G, fen = G.chess.fen(), uci = mv.from + mv.to + (mv.promotion || ''), w = G.coached && warning(fen, mv);
  if (!w || (G.hint?.fen === fen && G.hint.best === uci)) return playMove(mv);
  // Un sacrifice juste ne mérite pas d'avertissement
  board.setInteractive(null);
  let best = null; try { best = (await engine.search(fen, { depth: 12, movetime: 500, options: { UCI_LimitStrength: false } })).bestmove; } catch { /* sans moteur, on prévient */ }
  if (G !== g || G.over || G.chess.fen() !== fen) return;
  if (best === uci) return playMove(mv);
  render();
  board.resettle(); board.setArrows([{ ...w.threat, color: 'var(--threat)' }]); G.risky = mv; play('notify');
  modal(`<h2>Tu es sûr ?</h2><p>${w.text}</p><div class="btn-col"><button class="btn primary" data-act="rethink">Chercher un autre coup</button><button class="btn" data-act="riskIt">Jouer quand même</button></div>`);
}
const clockSide = () => (G.pending ? G.myColor : G.chess.turn());
// Comme en club : le tour ne passe qu'une fois la pendule enfoncée
function pressClock() {
  if (!G?.pending || G.over) return;
  const now = performance.now();
  if (G.tc.base) G.clock[G.myColor] += G.tc.inc * 1000 - (now - G.lastTick);
  G.lastTick = now; G.pending = false;
  play('move'); renderBars(); saveGame(); scheduleBot();
}
async function askHint() {
  if (!G?.coached || !canPlay() || G.hint?.busy) return;
  const g = G, fen = G.chess.fen();
  if (G.hint?.fen !== fen) {
    G.hint = { fen, level: 0, busy: true }; renderCoach();
    try { const r = await engine.search(fen, { depth: 12, movetime: 900, options: { UCI_LimitStrength: false } }); if (G !== g || G.hint?.fen !== fen) return; G.hint = { fen, level: 0, best: r.bestmove }; }
    catch (e) { G.hint = null; engineError(e); return; }
  }
  if (!G.hint.best) return;
  G.hint.level = Math.min(3, G.hint.level + 1); render();
}
function undoMove() {
  if (!G?.coached || G.over || G.thinking || G.chess.turn() !== G.myColor || G.chess.history().length < 2) return;
  G.chess.undo(); G.chess.undo(); G.viewPly = G.chess.history().length; G.hint = null; play('move'); render(); saveGame();
}
function coachMarks() {
  if (!G.coached || G.over || G.viewPly !== G.chess.history().length) return [];
  const h = G.hint?.fen === G.chess.fen() ? G.hint : null, out = [];
  if (G.vision) for (const [c, kind] of [[G.myColor, 'bad'], [other(G.myColor), 'good']]) out.push(...exposed(G.chess.fen(), c).map(x => ({ sq: x.sq, kind })));
  if (h?.level === 2) out.push({ sq: h.best.slice(0, 2), kind: 'good' });
  return out;
}
function renderCoach() {
  const el = $('#coach'); el.classList.toggle('hidden', !G.coached || G.over); if (!G.coached || G.over) return;
  const h = G.hint?.fen === G.chess.fen() ? G.hint : null, mine = canPlay();
  const text = h?.busy ? 'Je regarde la position…' : h?.level ? hintText(h.fen, h.best, h.level)
    : G.vision ? 'En rouge, tes pièces en danger. En vert, celles que tu peux prendre.'
    : !G.chess.history().length ? 'Je te préviens si une pièce risque d\'être perdue.' : mine ? 'À toi de jouer.' : `${G.opp.name} réfléchit.`;
  el.innerHTML = `<p class="coach-say">${ic('shield')}<span>${text}</span></p><div class="btn-row">
    <button class="btn sm" data-act="hintGame" ${mine && !h?.busy && (h?.level || 0) < 3 ? '' : 'disabled'}>${h?.level ? 'Plus précis' : 'Indice'}</button>
    <button class="btn sm ${G.vision ? 'dark' : ''}" data-act="vision" aria-pressed="${G.vision}">Dangers</button>
    <button class="btn sm" data-act="undoMove" ${mine && G.chess.history().length > 1 ? '' : 'disabled'}>Reprendre</button></div>`;
}

function playMove(mv, remote = false) {
  if (!G || G.over) return false;
  let m;
  try { m = G.chess.move(mv); } catch { return false; }
  if (!m) return false;
  G.pending = G.irl && m.color === G.myColor && !G.chess.isGameOver();
  if (G.tc.base) {
    const now = performance.now();
    if (G.clockRunning) { G.clock[m.color] -= now - G.lastTick; if (!G.pending) G.clock[m.color] += G.tc.inc * 1000; }
    G.clockRunning = true; G.lastTick = now;
  }
  const prev = G.viewPly, ply = G.chess.history().length;
  G.viewPly = ply;
  play(G.chess.inCheck() ? 'check' : m.captured ? 'capture' : /[kq]/.test(m.flags) ? 'castle' : 'move');
  if (G.mode === 'online' && !remote) online?.send({ t: 'move', uci: m.lan, clock: G.clock });
  stopScenario(false);
  render(prev === ply - 1 ? { move: m } : {});
  if (!G.irl) announce(m, G.chess, board);
  saveGame();
  if (!checkEnd() && G.mode === 'bot' && G.chess.turn() !== G.myColor && !G.pending) scheduleBot();
  return true;
}

function scheduleBot() {
  const id = G.id, botColor = G.chess.turn(), fen = G.chess.fen(), t0 = performance.now();
  G.thinking = true; renderBars();
  botMove(engine, fen, G.bot, G.tc.base ? G.clock[botColor] : null).then(uci => {
    if (!G || G.id !== id || G.over) return;
    let minT = G.tc.base ? Math.min(900, G.clock[botColor] / 40) : 700;
    minT *= 0.5 + Math.random();
    setTimeout(() => {
      if (!G || G.id !== id || G.over) return;
      G.thinking = false;
      if (uci) playMove({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    }, Math.max(0, minT - (performance.now() - t0)));
  }).catch(engineError);
}

function engineError(e) {
  console.error(e);
  toast('Le moteur n\'a pas pu démarrer. Ouvre le jeu via un lien http(s), pas en fichier local.', 6000);
}

function checkEnd() {
  const c = G.chess;
  if (c.isCheckmate()) endGame(other(c.turn()), 'par échec et mat');
  else if (c.isStalemate()) endGame('draw', 'par pat');
  else if (c.isInsufficientMaterial()) endGame('draw', 'matériel insuffisant');
  else if (c.isThreefoldRepetition()) endGame('draw', 'par triple répétition');
  else if (c.isDrawByFiftyMoves()) endGame('draw', 'règle des 50 coups');
  else return false;
  return true;
}

function onlyKing(color) { return !G.chess.board().flat().some(p => p && p.color === color && p.type !== 'k'); }
function timeout(color) {
  const w = other(color);
  if (onlyKing(w)) endGame('draw', 'temps écoulé, matériel insuffisant');
  else endGame(w, 'au temps');
}

// result: 'w' | 'b' | 'draw' | 'none'
function endGame(result, reason) {
  if (!G || G.over) return;
  G.over = true; G.result = result; G.reason = reason; G.thinking = false; G.pending = false; if (G.mode === 'bot') dropSaved();
  if (G.rated && result !== 'none') {
    const d = store.d, score = result === 'draw' ? 0.5 : result === G.myColor ? 1 : 0;
    const R = d.ratings[G.cat];
    G.eloBefore = shown(R);
    G.eloDelta = glicko(R, G.bot.elo, 60, score);
    d.games++; d[score === 1 ? 'w' : score === 0 ? 'l' : 'd']++;
    store.save(); renderHome();
  }
  if (result !== 'none' && G.chess.history().length > 1) {
    const H = store.d.history ||= [];
    H.unshift({ t: Date.now(), opp: G.opp.name, my: G.myColor, res: result, why: reason + (G.coached ? ', avec le coach' : ''), moves: hist().map(m => m.lan).join(' ') });
    H.length = Math.min(H.length, 30); store.save();
  }
  const won = result === G.myColor;
  play(won ? 'win' : result === 'draw' || result === 'none' ? 'end' : 'lose');
  if (won) setTimeout(() => confetti(), 300);
  render();
  setTimeout(showEndModal, 500);
}

function showEndModal() {
  if (!G || !G.over) return;
  const r = G.result, win = r === G.myColor, draw = r === 'draw';
  const title = r === 'none' ? 'Partie interrompue' : draw ? 'Partie nulle' : win ? 'Victoire !' : 'Défaite';
  const icon = ic(r === 'none' ? 'circle-help' : draw ? 'handshake' : win ? 'trophy' : 'flag');
  let elo = '';
  if (G.eloDelta != null) {
    const d = G.eloDelta, cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
    elo = `<div class="elo-change">${ic(CATS[G.cat].icon)} ${CATS[G.cat].label} : ${G.eloBefore} → <b>${shown(store.d.ratings[G.cat])}</b> <span class="${cls}">${d > 0 ? '+' : ''}${d}</span></div>`;
  }
  if (G.eloDelta != null && !placed(store.d.ratings[G.cat])) { const k = PLACEMENT - store.d.ratings[G.cat].n; elo = `<p class="small">Encore ${plural(k, 'partie')} pour connaître ton classement.</p>`; }
  const canRematch = G.mode === 'bot' || (G.mode === 'online' && G.connected);
  modal(`<div class="end-icon">${icon}</div><h2>${title}</h2><p class="muted">${esc(G.reason[0].toUpperCase() + G.reason.slice(1))}</p>${elo}${clubReport()}
    <div class="btn-col">
      <button class="btn primary" data-act="review">Comprendre ma partie</button>
      ${canRematch ? `<button class="btn" data-act="rematch">${ic('refresh-cw')} Revanche</button>` : ''}
      <button class="btn ghost" data-act="home">Menu principal</button>
    </div>`);
}

// ---------- Rendu de la partie ----------
function render(o = {}) {
  if (!G) return;
  document.body.classList.toggle('irl', G.irl && !G.over); board.touchMove = G.irl && !G.over;
  const h = hist(), p = G.viewPly, S = G.scn;
  const R = G.retry, X = !S && !R ? coachAt(p) : null;
  const fen = S ? S.fens[S.i] : R ? R.fen : fenAt(p);
  const tmp = new Chess(fen);
  let check = null;
  if (tmp.inCheck()) check = tmp.board().flat().find(x => x && x.type === 'k' && x.color === tmp.turn())?.square;
  const last = R ? R.move : S ? (S.i > 0 ? S.moves[S.i - 1] : (S.basePly > 0 ? h[S.basePly - 1] : null)) : (p > 0 ? h[p - 1] : null);
  board.setPosition(fen, { move: o.move, reverse: o.reverse, lastMove: last, check, ghost: !!S, danger: X?.danger });
  if (R) board.setInteractive(R.state === 'try' ? G.myColor : null, sq => new Chess(R.base).moves({ square: sq, verbose: true }));
  else board.setInteractive(!S && canPlay() ? G.myColor : null, sq => G.chess.moves({ square: sq, verbose: true }));
  // Analyse : badge, flèche + pièce fantôme du meilleur coup
  const A = G.analysis;
  board.setGhost(null); board.setBadge(null); board.setArrows([]); board.setMarks(coachMarks());
  if (!G.over && G.hint?.level === 3 && G.hint.fen === fen) board.setArrows([{ from: G.hint.best.slice(0, 2), to: G.hint.best.slice(2, 4), color: 'var(--best)' }]);
  if (S) {
    const nx = S.moves[S.i];
    if (nx) board.setArrows([{ from: nx.from, to: nx.to, color: 'var(--best)' }]);
  } else if (X) {
    const mine = h[p - 1].color === G.myColor, best = A.evals[p - 1]?.best, L = LEVELS[X.level], arrows = [];
    board.setBadge({ sq: h[p - 1].to, html: ic(L.icon), cls: `tone-${L.tone}` });
    if (X.threat) arrows.push({ ...X.threat, color: mine ? 'var(--threat)' : 'var(--best)' });
    if (mine && X.better && best) {
      const from = best.slice(0, 2), to = best.slice(2, 4);
      arrows.push({ from, to, color: 'var(--best)' });
      board.setGhost({ from, to, promotion: best[4], piece: new Chess(fenAt(p - 1)).get(from) });
    }
    board.setArrows(arrows);
  }
  renderEvalBar();
  renderBars();
  renderMoves();
  renderReview();
  renderActions(); renderCoach();
  document.body.classList.toggle('reviewing', !!G.over);
}

function renderEvalBar() {
  const A = G.analysis, ev = A?.evals[G.viewPly];
  const bar = $('#evalBar');
  const show = !!(A && G.over && store.d.prefs.expert);
  bar.classList.toggle('hidden', !show);
  $('.board-row').classList.toggle('with-eval', show);
  if (!show) return;
  const wp = ev ? ev.wp : 50;
  bar.classList.toggle('flip', board.orientation === 'b');
  $('#evalFill').style.height = wp + '%';
  const t = $('#evalTxt');
  t.textContent = ev ? evalText(ev).replace('+', '') : '…';
  t.className = wp >= 50 ? 'white-adv' : 'black-adv';
}

function material(fen) {
  const cnt = { w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 } };
  for (const ch of fen.split(' ')[0]) if (/[a-z]/i.test(ch)) cnt[ch === ch.toUpperCase() ? 'w' : 'b'][ch.toLowerCase()]++;
  return cnt;
}
function capturedHtml(color, cnt) {
  const opp = other(color), init = { p: 8, n: 2, b: 2, r: 2, q: 1 }, V = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const N = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen' };
  let h = '';
  for (const t of ['p', 'n', 'b', 'r', 'q']) {
    const miss = Math.max(0, init[t] - cnt[opp][t]);
    if (miss) h += `<span class="cgroup">${`<i class="piece ${N[t]} ${opp === 'w' ? 'white' : 'black'}"></i>`.repeat(miss)}</span>`;
  }
  const sc = c => Object.keys(V).reduce((a, t) => a + V[t] * cnt[c][t], 0);
  const diff = sc(color) - sc(opp);
  return h + (diff > 0 ? `<span class="adv">+${diff}</span>` : '');
}

function sceneClock() {
  if (!G || G.over || !(G.tc.base || G.irl)) return null;
  const t = c => (G.tc.base ? fmtClock(G.clock[c]) : 'libre');
  return { me: t(G.myColor), opp: t(other(G.myColor)), name: G.opp.name, on: clockSide() === G.myColor, press: G.pending };
}
function renderBars() {
  if (!G) return;
  board.v3?.setClock(sceneClock());
  const bottom = board.orientation, top = other(bottom);
  const cnt = material(fenAt(G.viewPly));
  for (const [id, col] of [['#barTop', top], ['#barBottom', bottom]]) {
    const me = col === G.myColor;
    const info = me ? { name: store.d.name, elo: G.mode === 'bot' && placed(store.d.ratings[G.cat]) ? rtxt(store.d.ratings[G.cat]) : null, color: '#5d9cec' } : G.opp;
    const active = !G.over && clockSide() === col, press = G.pending && me;
    const think = !me && G.thinking ? '<span class="thinking"><i></i><i></i><i></i></span>' : '';
    $(id).innerHTML = `${!me && G.mode === 'bot' && BOTS.includes(G.bot) ? medal(BOTS.indexOf(G.bot)) : `<span class="avatar">${esc(info.name[0]?.toUpperCase() || '?')}</span>`}
      <div class="pmeta"><div class="pname">${esc(info.name)}${info.elo != null ? ` <span class="pelo">(${info.elo})</span>` : ''}${think}</div>
      <div class="capt">${capturedHtml(col, cnt)}</div></div>
      ${press ? `<button class="btn primary press" data-act="press">${G.tc.base ? '<span class="long">Appuie sur la pendule</span><span class="short">Pendule</span>' : 'Coup terminé'}</button>` : ''}${G.tc.base ? `<div class="clock ${active ? 'on' : ''}" data-c="${col}">${fmtClock(G.clock[col])}</div>` : ''}`;
  }
}
function renderClocks() {
  board.v3?.setClock(sceneClock());
  document.querySelectorAll('.clock[data-c]').forEach(el => {
    const c = el.dataset.c, ms = G.clock[c];
    el.textContent = fmtClock(ms);
    el.classList.toggle('low', ms < 20000);
    el.classList.toggle('on', !G.over && clockSide() === c);
  });
}

const glyph = L => `<i class="glyph tone-${L.tone}">${ic(L.icon)}</i>`;
// Notation imagée : la pièce puis la case d'arrivée
function figMove(m) {
  if (/[kq]/.test(m.flags)) return `${pieceImg('k', m.color, 'fig')}Roque`;
  return `${pieceImg(m.piece, m.color, 'fig')}${m.captured ? '<small>prend</small> ' : ''}${m.to}${m.san.endsWith('#') ? ' <small>mat</small>' : m.san.endsWith('+') ? ' <small>échec</small>' : ''}`;
}
function renderMoves() {
  const h = hist(), A = G.analysis;
  let html = '';
  for (let i = 0; i < h.length; i += 2) {
    html += `<div class="mrow"><span class="mnum">${i / 2 + 1}.</span>`;
    for (const j of [i, i + 1]) {
      if (j >= h.length) { html += '<span class="mv empty"></span>'; continue; }
      const c = A?.cls[j], L = c && LEVELS[levelOf(c.cls)], X = store.d.prefs.expert;
      html += `<button class="mv ${G.viewPly === j + 1 ? 'cur' : ''}" data-act="goto" data-ply="${j + 1}">${L && (L.tone !== 'good' || L.icon === 'star') ? glyph(L) : ''}${G.irl && !G.over ? (h[j].color === G.myColor && !G.sheet?.[j] ? '<small>à noter</small>' : esc(frSan(h[j].san))) : X ? esc(frSan(h[j].san)) : figMove(h[j])}</button>`;
    }
    html += '</div>';
  }
  const el = $('#moves'); renderSheet();
  el.innerHTML = html || '<p class="muted center">Les coups joués s\'affichent ici.</p>';
  const cur = el.querySelector('.cur');
  if (cur) {
    const top = cur.offsetTop - el.offsetTop;
    if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - 30) el.scrollTop = top - el.clientHeight / 2;
  } else if (G.viewPly === h.length) el.scrollTop = el.scrollHeight;
}

function clubReport() {
  if (!G.irl) return '';
  const n = hist().filter(m => m.color === G.myColor).length, ok = Object.values(G.sheet || {}).filter(x => x === 'ok').length;
  if (!n) return '';
  return `<p class="small"><b>Comme en club :</b> ${ok} coup${ok > 1 ? 's' : ''} bien noté${ok > 1 ? 's' : ''} sur ${n}, ${G.slips ? `${plural(G.slips, 'oubli')} de la règle « pièce touchée »` : 'règle « pièce touchée » respectée'}.</p>`;
}
// Feuille de partie : en club, on écrit soi-même ses coups
const bare = s => frSan(s).replace(/[+#x=\s]/g, '').replace(/0/g, 'O').toLowerCase();
function renderSheet() {
  const f = $('#noteForm'), todo = G.irl && !G.over ? hist().findIndex((m, i) => m.color === G.myColor && !G.sheet?.[i]) : -1;
  f.classList.toggle('hidden', todo < 0); if (todo < 0 || +f.dataset.i === todo) return;
  f.dataset.i = todo; f.querySelector('label').textContent = `Écris ton coup n° ${Math.floor(todo / 2) + 1}`; $('#noteIn').value = '';
}
$('#noteForm').addEventListener('submit', e => {
  e.preventDefault(); if (!G) return;
  const i = +e.target.dataset.i, m = hist()[i], v = $('#noteIn').value.trim(); if (!m || !v) return;
  const ok = v.replace(/[+#x=\s]/g, '').replace(/0/g, 'O').toLowerCase() === bare(m.san);
  play(ok ? 'success' : 'error');
  if (!ok && G.tryNote !== i) { G.tryNote = i; toast('Pas tout à fait. La lettre de la pièce (rien pour un pion), puis la case d\'arrivée. Encore un essai.', 4200); $('#noteIn').select(); return; }
  (G.sheet ||= {})[i] = ok ? 'ok' : 'ko'; e.target.dataset.i = -1;
  toast(ok ? 'Bien noté.' : `On écrit ${frSan(m.san)}.`); renderMoves(); saveGame();
});

function renderActions() {
  const a = $('#actions');
  if (!G.over) {
    const n = G.chess.history().length;
    a.innerHTML = (n < 2 && G.mode === 'bot' ? `<button class="btn" data-act="abort">${ic('x')} Annuler</button>` : `<button class="btn" data-act="resign">${ic('flag')} Abandonner</button>`)
      + (G.mode === 'online' ? `<button class="btn" data-act="draw">${ic('handshake')} Proposer nulle</button>` : '');
  } else {
    const canRematch = G.mode === 'bot' || (G.mode === 'online' && G.connected);
    a.innerHTML = (canRematch ? `<button class="btn" data-act="rematch">${ic('refresh-cw')} Revanche</button>` : '')
      + '<button class="btn primary" data-act="home">Nouvelle partie</button>';
  }
}

// ---------- Revue ----------
function startAnalysis() {
  if (!G || !G.over || G.analysing || G.analysis?.done) return;
  G.analysing = true;
  const id = G.id;
  if (!engine.ready) toast('Chargement du moteur…');
  analyseGame(engine, G.startFen, hist(), res => {
    if (!G || G.id !== id) return;
    G.analysis = res;
    if (res.done) { G.analysing = false; G.noted = noteErrors(store, res, hist(), G.myColor, G.opp.name); }
    render();
  }, () => !G || G.id !== id).catch(e => { if (G) G.analysing = false; engineError(e); render(); });
  G.viewPly = 0;
  render(); window.scrollTo(0, 0);
}

// Explication du coup affiché (calculée une fois par coup)
function coachAt(p) {
  const A = G.analysis, c = p > 0 && A?.cls[p - 1];
  if (!c || !A.evals[p]) return null;
  const m = hist()[p - 1];
  return (A.coach ||= {})[p] ||= explain({ m, ply: p - 1, cls: c.cls, evB: A.evals[p - 1], evA: A.evals[p], me: m.color === G.myColor, took: c.took });
}

function renderReview() {
  const el = $('#review');
  el.classList.toggle('hidden', !G.over);
  if (!G.over) return;
  const A = G.analysis, p = G.viewPly, X = store.d.prefs.expert;
  if (!A) {
    el.innerHTML = `<div class="bilan"><h2>Comprendre ma partie</h2><p>Les moments importants, expliqués simplement, et la possibilité de rejouer tes erreurs.</p></div>
      <button class="btn primary wide" data-act="review" ${G.analysing ? 'disabled' : ''}>${G.analysing ? 'Lecture de la partie…' : 'Lancer l\'analyse'}</button>`;
    return;
  }
  const pct = Math.round(A.progress * 100), now = standing(A.evals[p], G.myColor);
  const body = G.retry ? retryHtml() : G.scn ? scenarioHtml() : p === 0 ? bilanHtml() : moveHtml();
  el.innerHTML = `${p === 0 ? '' : `<div class="rv-top"><h2>Coup ${Math.ceil(p / 2)}</h2>
      ${A.done ? '<button class="btn sm ghost" data-act="first">Retour au bilan</button>' : ''}</div>`}
    ${A.done ? '' : `<div><p class="small">Lecture de la partie : ${pct} %</p><div class="progress"><i style="width:${pct}%"></i></div></div>`}
    ${body}
    <div class="gauge"><p>${p === 0 && A.done ? 'Le fil de la partie' : now.text}</p>
      <div class="gcap"><span>Tu mènes</span></div><canvas id="graph" aria-label="Courbe de la partie : en haut tu mènes, en bas l'adversaire mène"></canvas><div class="gcap"><span>L'adversaire mène</span></div></div>
    ${X ? expertHtml() : ''}
    <button class="btn sm ghost" data-act="expert">${X ? 'Masquer les détails techniques' : 'Afficher les détails techniques'}</button>`;
  drawGraph();
}

// Le coup vient de l'adversaire : on l'appelle par son nom
const named = (t, me) => (me ? t : t.replace(/[Ll]'adversaire/g, G.opp.name));
function bilanHtml() {
  const A = G.analysis, h = hist();
  if (!A.done) return '<div class="bilan"><h2>Ta partie</h2><p>Chaque coup est rejoué par le moteur. Le bilan arrive juste après.</p></div>';
  const s = A.summary ||= summary(A, h, G.myColor, G.result), word = WORLDS[store.d.prefs.world].moment;
  return `<div class="bilan"><h2>${s.title}</h2><p>${s.text}</p></div>
    ${s.moments.length ? `<button class="btn primary wide" data-act="goto" data-ply="${s.moments[0].i + 1}">Voir le premier moment</button>` : ''}
    ${s.moments.length ? `<div><h3 style="margin-top:0">${s.moments.length > 1 ? `Les ${s.moments.length} moments qui ont compté` : 'Le moment qui a compté'}</h3>
      <div class="moments">${s.moments.map((k, i) => `<button class="moment" data-act="goto" data-ply="${k.i + 1}">${glyph(LEVELS[k.x.level])}
        <span><b>${word} ${i + 1}, coup ${Math.floor(k.i / 2) + 1}</b><small>${esc(named(k.x.why, k.me))}</small></span>${ic('chevron-right')}</button>`).join('')}</div></div>` : ''}
    ${s.tip ? `<div class="tip">${ic('lightbulb')}<div><b>Pour la prochaine partie</b><p>${s.tip}</p></div></div>` : ''}
    ${G.noted ? `<p class="small">${G.noted > 1 ? `${G.noted} positions ajoutées` : 'Une position ajoutée'} à ton carnet d'erreurs, à rejouer dans l'onglet Apprendre.</p>` : ''}
    ${h.length ? `<button class="btn sm" data-act="postcard">${ic('image')} Créer la carte postale</button>` : ''}`;
}

function moveHtml() {
  const x = coachAt(G.viewPly), A = G.analysis, p = G.viewPly;
  if (!x) return '<p class="muted">Ce coup est en cours de lecture…</p>';
  const L = LEVELS[x.level], mine = hist()[p - 1].color === G.myColor, evA = A.evals[p];
  const legend = [x.threat && (mine ? ['--threat', 'La menace'] : ['--best', 'Ta chance']), mine && x.better && ['--best', 'Le meilleur coup']].filter(Boolean);
  const acts = [
    mine && x.better && A.done ? '<button class="btn sm primary" data-act="retry">Rejouer ce coup</button>' : '',
    x.better ? '<button class="btn sm" data-act="scnAlt">Montrer la bonne suite</button>' : evA?.pv?.length && evA.mate !== 0 ? '<button class="btn sm" data-act="scnNext">Voir la suite idéale</button>' : ''
  ].join('');
  return `<div class="explain"><div>
      <div class="verdict t-${L.tone}">${glyph(L)}<h2>${L.label}${mine ? '' : ` de ${esc(G.opp.name)}`}</h2></div>
      <p class="said">${esc(named(x.what, mine))}.</p><p class="why">${esc(named(x.why, mine))}</p></div>
    ${x.better ? `<div class="better"><b>${mine ? 'Il valait mieux' : 'Son meilleur choix'} : ${x.better[0].toLowerCase() + x.better.slice(1)}.</b><p>${x.betterWhy}</p></div>` : ''}
    ${legend.length ? `<div class="legend">${legend.map(([c, t]) => `<span><i style="--c:var(${c})"></i>${t}</span>`).join('')}</div>` : ''}
    ${acts ? `<div class="btn-row">${acts}</div>` : ''}</div>`;
}

function expertHtml() {
  const A = G.analysis, p = G.viewPly, h = hist(), c = p > 0 && A.cls[p - 1], best = p > 0 && A.evals[p - 1]?.best;
  const acc = k => `<span>${k === 'w' ? 'Blancs' : 'Noirs'}${k === G.myColor ? ' (toi)' : ''} <b>${A.acc[k] != null ? A.acc[k].toFixed(1) : '…'}</b></span>`;
  return `<div class="expert">
    ${c ? `<div>${esc(frSan(h[p - 1].san))} : ${CLASSES[c.cls].label.toLowerCase()}, évaluation ${evalText(A.evals[p])}${best && best !== h[p - 1].lan ? `, meilleur coup ${esc(frSan(uciToSan(fenAt(p - 1), best)))}` : ''}</div>` : ''}
    <div class="accs"><span>Précision</span>${acc('w')}${acc('b')}</div>
    ${A.done ? `<table class="counts"><thead><tr><th>Blancs</th><th></th><th>Noirs</th></tr></thead><tbody>${Object.entries(CLASSES).map(([k, i]) => `<tr><td class="cw-n">${A.counts.w[k] || 0}</td><td><i class="glyph" style="color:#14101c;background:color-mix(in srgb, ${i.color} 70%, white)">${i.sym}</i>${i.label}</td><td class="cb-n">${A.counts.b[k] || 0}</td></tr>`).join('')}</tbody></table>` : ''}</div>`;
}

async function makePostcard() {
  const h = hist(), s = G.analysis.summary, won = G.result === G.myColor, last = h[h.length - 1];
  // Le plus beau coup du joueur, jamais une erreur
  const rank = (m, i) => { const l = levelOf(G.analysis.cls[i].cls); return m.color !== G.myColor || !['strong', 'good'].includes(l) ? -1 : (l === 'strong' ? 6 : 0) + (m.captured ? 2 : 0) + (m.san.includes('+') ? 1 : 0) + i / 1000; };
  const top = last.san.endsWith('#') && won ? h.length - 1 : h.reduce((b, m, i) => (rank(m, i) > rank(h[b], b) ? i : b), 0);
  const m = h[top], x = coachAt(top + 1), who = m.color === G.myColor;
  toast('Création de la carte…');
  try {
    const { sharePostcard } = await import('./postcard.js?v=10');
    const r = await sharePostcard({ fen: m.after, flip: board.orientation === 'b', from: m.from, to: m.to, title: won ? 'Victoire' : G.result === 'draw' ? 'Partie nulle' : 'Belle bataille',
      text: `Coup ${Math.floor(top / 2) + 1} : ${who ? x.what.replace(/^Ton /, 'mon ').replace(/^Ta /, 'ma ').replace(/^Tu mets ton/, 'je mets mon') : x.what[0].toLowerCase() + x.what.slice(1)}${m.san.endsWith('#') ? ', échec et mat' : ''}.`, foot: `${store.d.name} contre ${G.opp.name}, ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` });
    if (r === 'saved') toast('Carte postale enregistrée dans tes téléchargements.');
  } catch (e) { console.error(e); toast('La carte n\'a pas pu être créée.'); }
}

// ---------- Rejouer une erreur ----------
function startRetry() {
  const ply = G?.retry ? G.retry.ply : (G?.viewPly || 0) - 1;
  if (!G?.analysis?.done || ply < 0) return;
  const base = fenAt(ply);
  stopScenario(false);
  G.viewPly = ply + 1;
  G.retry = { ply, base, fen: base, move: null, state: 'try', text: '' };
  render();
}
async function tryBetter(mv) {
  const R = G.retry; if (!R || R.state !== 'try') return;
  let m; try { m = new Chess(R.base).move(mv); } catch { return; }
  R.fen = m.after; R.move = m; R.state = 'wait';
  play(m.captured ? 'capture' : 'move'); render({ move: m });
  const evB = G.analysis.evals[R.ply];
  try {
    const evA = await evalPosition(engine, m.after, { depth: 13, movetime: 1200 });
    if (!G || G.retry !== R) return;
    const c = classifyMove(m, evB, evA), x = explain({ m, ply: R.ply, cls: c.cls, evB, evA, me: true }), ok = ['strong', 'good'].includes(x.level);
    R.state = ok ? 'ok' : 'no'; R.text = x.why;
    play(ok ? 'success' : 'error'); if (ok) board.flash(m.to, 'good', 900); else board.flash(m.to, 'bad', 900);
    renderReview();
  } catch (e) { if (G?.retry === R) { G.retry = null; render(); } engineError(e); }
}
function retryHtml() {
  const R = G.retry;
  if (R.state === 'try') return `<div class="bilan"><h2>À toi de jouer</h2><p>Tu as ${G.myColor === 'w' ? 'les blancs' : 'les noirs'}. Trouve un meilleur coup que dans la partie.</p></div><div class="btn-row"><button class="btn sm" data-act="retryStop">Voir l'explication</button></div>`;
  if (R.state === 'wait') return `<div class="bilan"><h2>Voyons voir…</h2><p>${sayMove(R.move, true)}.</p></div>`;
  const L = R.state === 'ok' ? { icon: 'check', tone: 'good' } : { icon: 'x', tone: 'bad' };
  return `<div class="explain"><div><div class="verdict t-${L.tone}">${glyph(L)}<h2>${R.state === 'ok' ? 'Bien trouvé' : 'Pas encore'}</h2></div><p class="said">${sayMove(R.move, true)}.</p><p class="why">${R.text}</p></div>
    <div class="btn-row">${R.state === 'ok' ? '' : '<button class="btn sm primary" data-act="retryAgain">Réessayer</button>'}<button class="btn sm ${R.state === 'ok' ? 'primary' : ''}" data-act="retryStop">${R.state === 'ok' ? 'Continuer' : 'Voir l\'explication'}</button></div></div>`;
}


// ---------- Scénarios (meilleure ligne jouée en pièces fantômes) ----------
function buildScenario(basePly, pv, title) {
  const c = new Chess(fenAt(basePly)), fens = [c.fen()], moves = [];
  for (const u of pv) {
    try { moves.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); fens.push(c.fen()); } catch { break; }
  }
  return moves.length ? { basePly, fens, moves, i: 0, title, timer: null, playing: false, mate: c.isCheckmate() } : null;
}
function startScenario(kind) {
  const A = G?.analysis, p = G?.viewPly; if (!A || !p) return;
  stopScenario(false);
  const cut = pv => (store.d.prefs.expert ? pv : pv.slice(0, 5));
  const S = kind === 'alt' ? buildScenario(p - 1, cut(A.evals[p - 1]?.pv || []), 'Ce qu\'il fallait jouer') : buildScenario(p, cut(A.evals[p]?.pv || []), 'La suite idéale');
  if (!S) { toast('Pas de ligne disponible pour ce coup.'); render(); return; }
  G.scn = S; render(); playScenario();
}
function playScenario() {
  const S = G?.scn; if (!S) return;
  if (S.i >= S.moves.length) { S.i = 0; render(); }
  S.playing = true; clearTimeout(S.timer);
  const step = () => {
    if (!G || G.scn !== S || !S.playing) return;
    if (S.i >= S.moves.length) { S.playing = false; renderReview(); return; }
    scnStep(1, true); S.timer = setTimeout(step, 1000);
  };
  S.timer = setTimeout(step, 600); renderReview();
}
function scnStep(d, auto = false) {
  const S = G?.scn; if (!S) return;
  if (!auto) { S.playing = false; clearTimeout(S.timer); }
  const ni = S.i + d; if (ni < 0 || ni > S.moves.length) { renderReview(); return; }
  const o = d > 0 ? { move: S.moves[ni - 1] } : { move: S.moves[S.i - 1], reverse: true };
  S.i = ni;
  if (d > 0) play(S.moves[ni - 1].captured ? 'capture' : 'move');
  render(o);
}
function stopScenario(rerender = true) {
  if (!G?.scn) return;
  clearTimeout(G.scn.timer); G.scn = null;
  if (rerender) render();
}
function scenarioHtml() {
  const S = G.scn, n = Math.abs(G.analysis.evals[S.basePly]?.mate || 0);
  const line = store.d.prefs.expert ? `<p class="scn-line">${S.moves.map((m, k) => {
    const num = S.fens[k].split(' ')[5];
    const pre = m.color === 'w' ? `<i class="mn">${num}.</i> ` : k === 0 ? `<i class="mn">${num}…</i> ` : '';
    return `${pre}<span class="sm-mv ${k === S.i - 1 ? 'cur' : ''} ${k >= S.i ? 'todo' : ''}">${esc(frSan(m.san))}</span>`;
  }).join(' ')}</p>` : `<ol class="steps">${S.moves.map((m, k) => `<li class="${k === S.i - 1 ? 'cur' : k < S.i ? 'done' : ''}">${sayMove(m, m.color === G.myColor)}</li>`).join('')}</ol>`;
  return `<div class="explain"><div class="bilan"><h2>${S.title}</h2>${S.mate && n ? `<p>Échec et mat en ${n} coup${n > 1 ? 's' : ''}.</p>` : ''}</div>${line}
    <div class="btn-row"><button class="btn sm" data-act="scnPrev" aria-label="Coup précédent">${ic('chevron-left')}</button><button class="btn sm" data-act="scnToggle">${S.playing ? 'Pause' : 'Lire'}</button><button class="btn sm" data-act="scnFwd" aria-label="Coup suivant">${ic('chevron-right')}</button><button class="btn sm ghost" data-act="scnClose">Fermer</button></div></div>`;
}

// Courbe vue par le joueur : au-dessus du milieu il mène, en dessous l'adversaire mène
function drawGraph() {
  const cv = $('#graph'); if (!cv || !G?.analysis) return;
  const A = G.analysis, n = G.chess.history().length, w = cv.clientWidth || 300, H = 84, dpr = devicePixelRatio || 1;
  cv.width = w * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const X = i => 5 + (n ? i / n : 0) * (w - 10), Y = e => 8 + (1 - (G.myColor === 'w' ? e.wp : 100 - e.wp) / 100) * (H - 16), mid = H / 2;
  const pts = A.evals.map((e, i) => e && [X(i), Y(e)]).filter(Boolean);
  if (!pts.length) return;
  for (const [y, col] of [[0, '--good'], [mid, '--bad']]) {
    x.save(); x.beginPath(); x.rect(0, y, w, mid); x.clip();
    x.beginPath(); x.moveTo(pts[0][0], mid); pts.forEach(q => x.lineTo(...q)); x.lineTo(pts.at(-1)[0], mid); x.closePath();
    x.fillStyle = cssVar(col); x.fill(); x.restore();
  }
  x.fillStyle = cssVar('--txt-2'); x.fillRect(0, mid - .5, w, 1);
  if (A.done && A.summary) for (const k of A.summary.moments) {
    x.beginPath(); x.arc(X(k.i + 1), Y(A.evals[k.i + 1]), 5, 0, 7); x.fillStyle = cssVar('--panel'); x.fill(); x.lineWidth = 3; x.strokeStyle = cssVar('--txt'); x.stroke();
  }
  if (G.viewPly) { x.fillStyle = cssVar('--txt'); x.fillRect(X(G.viewPly) - 1, 0, 2, H); }
  cv.onclick = e => { const r = cv.getBoundingClientRect(); goto(Math.round((e.clientX - r.left - 5) / (r.width - 10) * n)); };
}

function goto(p) {
  if (!G) return;
  if (G.retry) { G.retry = null; G.viewPly = Math.max(0, Math.min(G.chess.history().length, p)); render(); return; }
  if (G.scn) { stopScenario(false); G.viewPly = Math.max(0, Math.min(G.chess.history().length, p)); render(); return; }
  const n = G.chess.history().length;
  p = Math.max(0, Math.min(n, p));
  const cur = G.viewPly; if (p === cur) return;
  const h = hist();
  let o = {};
  if (p === cur + 1) { o = { move: h[p - 1] }; play(h[p - 1].san.includes('+') ? 'check' : h[p - 1].captured ? 'capture' : 'move'); }
  else if (p === cur - 1) o = { move: h[cur - 1], reverse: true };
  G.viewPly = p;
  render(o);
  const c = G.analysis?.cls[p - 1];
  if (o.move && !o.reverse && c && (c.cls === 'blunder' || c.cls === 'miss')) shake($('#board'));
}

// ---------- Ami en ligne ----------
function onlineHandlers() {
  return {
    open: () => { if (!online.isHost) online.send({ t: 'hello', name: store.d.name }); },
    data: onData,
    close: () => {
      if (G && G.mode === 'online') {
        G.connected = false;
        if (!G.over) endGame('none', 'Connexion perdue avec ton adversaire.');
        else { toast('Ton adversaire a quitté la partie.'); render(); }
      }
    },
    error: e => toast('Erreur de connexion : ' + (e.type || e.message))
  };
}

function onData(d) {
  switch (d.t) {
    case 'hello':
      if (online.isHost && (!G || G.mode !== 'online' || G.over)) hostStart(pickColor(), d.name);
      break;
    case 'busy':
      modal('<h2>Partie déjà en cours</h2><p class="muted">Ce lien est déjà utilisé par quelqu\'un d\'autre.</p><button class="btn" data-act="home">Menu</button>');
      break;
    case 'start':
      if (online.isHost || !['w', 'b'].includes(d.color)) return;
      history.replaceState(null, '', location.pathname);
      newGame({ mode: 'online', myColor: d.color, opp: { name: cleanName(d.name), elo: null, color: '#e57373' }, tc: tcOf(d.tc) });
      break;
    case 'move':
      if (!G || G.over || G.chess.turn() === G.myColor || typeof d.uci !== 'string') return;
      if (playMove({ from: d.uci.slice(0, 2), to: d.uci.slice(2, 4), promotion: d.uci[4] }, true) && d.clock && G.tc.base) {
        G.clock.w = +d.clock.w || 0; G.clock.b = +d.clock.b || 0; G.lastTick = performance.now(); renderClocks();
      }
      break;
    case 'resign': if (G && !G.over) endGame(G.myColor, 'Ton adversaire a abandonné.'); break;
    case 'flag': if (G && !G.over) timeout(other(G.myColor)); break;
    case 'draw-offer':
      if (!G || G.over) return;
      play('notify');
      modal(`<h2>Proposition de nulle</h2><p class="muted">${esc(G.opp.name)} propose la nulle.</p>
        <div class="btn-col"><button class="btn primary" data-act="drawYes">Accepter</button><button class="btn" data-act="drawNo">Refuser</button></div>`);
      break;
    case 'draw-yes': if (G && !G.over) endGame('draw', 'par accord mutuel'); break;
    case 'draw-no': toast('Nulle refusée'); break;
    case 'rematch':
      if (!G || !G.over) return;
      play('notify');
      modal(`<h2>Revanche ?</h2><p class="muted">${esc(G.opp.name)} te propose une revanche.</p>
        <div class="btn-col"><button class="btn primary" data-act="rematchYes">Accepter</button><button class="btn" data-act="rematchNo">Refuser</button></div>`);
      break;
    case 'rematch-yes': if (online.isHost && G) hostStart(other(G.myColor), G.opp.name); break;
    case 'rematch-no': toast('Revanche refusée'); break;
  }
}

function hostStart(hostColor, guestName) {
  const tc = tcOf(store.d.tc);
  online.send({ t: 'start', color: other(hostColor), tc: tc.id, name: store.d.name });
  newGame({ mode: 'online', myColor: hostColor, opp: { name: cleanName(guestName), elo: null, color: '#e57373' }, tc });
}

async function hostGame() {
  closeOnline();
  online = new Online(onlineHandlers());
  modal('<h2>Défier un ami</h2><p class="muted">Création du lien privé…</p><div class="spinner"></div>');
  try {
    const id = await online.host();
    hostLink = location.origin + location.pathname + '#j=' + id;
    const tc = tcOf(store.d.tc), col = COLORS.find(c => c.id === store.d.color);
    const wa = 'https://wa.me/?text=' + encodeURIComponent('Je te défie sur ChessM ♟️ Clique ici : ' + hostLink);
    modal(`<h2>Défier un ami</h2>
      <p>Envoie ce lien. La partie démarre dès que ton ami l'ouvre.<br><b>Garde cette page ouverte.</b></p>
      <input class="linkbox" readonly value="${esc(hostLink)}" onclick="this.select()">
      <div class="btn-row">
        <a class="btn wa" href="${wa}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <button class="btn" data-act="copyLink">${ic('copy')} Copier</button>
        ${navigator.share ? `<button class="btn" data-act="shareLink">${ic('share-2')} Partager</button>` : ''}
      </div>
      <p class="muted small">Temps : ${tc.label} (${tc.sub.toLowerCase()}), ta couleur : ${col.label}</p>
      <div class="waiting"><div class="spinner"></div><span>En attente de ton ami…</span></div>
      <button class="btn ghost" data-act="cancelHost">Annuler</button>`);
  } catch (e) {
    modal(`<h2>Impossible de créer le lien</h2><p class="muted">Vérifie ta connexion internet puis réessaie.</p><button class="btn" data-act="closeModal">OK</button>`);
    closeOnline();
  }
}

function joinFromHash() {
  const m = location.hash.match(/^#j=(echecs-[a-z0-9]{6,20})$/);
  if (!m) return;
  modal(`<div class="end-icon">${ic('swords')}</div><h2>On t'a défié aux échecs !</h2><p class="muted">Choisis ton pseudo puis rejoins la partie.</p>
    <input class="linkbox" id="joinName" maxlength="16" value="${esc(store.d.name)}">
    <div class="btn-col"><button class="btn primary" data-act="join" data-id="${m[1]}">Rejoindre la partie</button>
    <button class="btn ghost" data-act="home">Plus tard</button></div>`);
}

async function join(id) {
  const n = cleanName($('#joinName')?.value);
  store.d.name = n; store.save(); renderHome();
  closeOnline();
  online = new Online(onlineHandlers());
  modal('<h2>Connexion…</h2><p class="muted">Connexion à la partie de ton ami.</p><div class="spinner"></div><button class="btn ghost" data-act="home">Annuler</button>');
  try { await online.join(id); }
  catch {
    if (online?.closed) return;
    history.replaceState(null, '', location.pathname);
    modal('<h2>Lien expiré</h2><p class="muted">Ton ami a peut-être fermé la page. Demande-lui un nouveau lien.</p><button class="btn" data-act="home">Menu</button>');
    closeOnline();
  }
}

function closeOnline() { if (online) { online.close(); online = null; } }

// ---------- Actions ----------
function goHome(fromPop = false) {
  if (G && !G.over && G.mode === 'bot') saveGame();
  else if (G && !G.over && G.chess.history().length >= 2) {
    modal('<h2>Quitter la partie ?</h2><p>Ton ami sera déclaré gagnant.</p><div class="btn-col"><button class="btn primary" data-act="closeModal">Continuer à jouer</button><button class="btn" data-act="quitYes">Quitter</button></div>');
    return false;
  }
  closeOnline(); closeModal(); puzzles.close(); learn.close();
  G = null;
  document.body.classList.remove('reviewing', 'irl');
  if (location.hash) history.replaceState(history.state, '', location.pathname);
  renderHome(); showScreen('home');
  if (!fromPop && history.state?.s === 'sub') history.back();
  return true;
}
window.addEventListener('popstate', () => {
  if (document.body.dataset.screen !== 'home' && !goHome(true)) history.pushState({ s: 'sub' }, '');
});
function resign(force) {
  if (!G || G.over) return;
  if (!force) { modal('<h2>Abandonner ?</h2><p>La partie sera perdue, mais tu pourras la revoir.</p><div class="btn-col"><button class="btn primary" data-act="closeModal">Continuer à jouer</button><button class="btn" data-act="resignYes">Abandonner</button></div>'); return; }
  if (G.mode === 'online') online?.send({ t: 'resign' });
  endGame(other(G.myColor), 'par abandon');
}
function rematch() {
  if (!G || !G.over) return;
  if (G.mode === 'bot') {
    const bot = G.bot, col = store.d.color === 'r' ? other(G.myColor) : store.d.color;
    newGame({ mode: 'bot', bot, myColor: col, opp: { name: bot.name, elo: bot.elo, color: bot.color } });
  } else if (G.connected) { online.send({ t: 'rematch' }); closeModal(); toast('Revanche proposée…'); }
}

const ACT = {
  home: () => goHome(),
  tab: b => { if (document.body.dataset.screen !== 'home' && !goHome()) return; store.d.tab = b.dataset.v; store.save(); renderHome(); window.scrollTo(0, 0); },
  pickBot: b => { store.d.bot = +b.dataset.i; store.save(); renderHome(); },
  start: () => {
    const s = store.d.saved;
    if (!s) return ACT.startNew();
    modal(`<h2>Une partie t'attend</h2><p>Ta partie contre ${BOTS[s.bot].name} n'est pas finie.</p><div class="btn-col"><button class="btn primary" data-act="resume">La reprendre</button><button class="btn" data-act="startNew">En commencer une nouvelle</button></div>`);
  },
  startNew: () => startBot(Math.min(BOTS.length - 1, store.d.bot ?? 2)),
  level: b => setLevel(b.dataset.v), startSchool: () => { closeModal(); learn.start(); },
  firstGame: () => { const P = store.d.prefs; P.coach = true; P.irl = false; store.d.bot = 0; store.d.tc = '0'; store.save(); learn.close(); ACT.start(); }, past: b => openPast(+b.dataset.i), allGames: () => { store.d.allGames = true; renderHistory(); },
  rule: b => learn.rule(b.dataset.k, +(b.dataset.j || 0)), quiz: b => learn.quiz(+b.dataset.v),
  toggleSound: () => { store.d.sound = sound.enabled = !store.d.sound; store.save(); renderHome(); },
  tc: b => { store.d.tc = b.dataset.v; store.save(); renderHome(); },
  color: b => { store.d.color = b.dataset.v; store.save(); renderHome(); },
  world: b => { store.d.prefs.world = b.dataset.v; store.save(); applyTheme(); renderHome(); if ($('#modalBox .settings-modal') && !$('#modal').classList.contains('hidden')) openSettings(); if (G) render(); },
  pieces: b => { store.d.prefs.pieces = b.dataset.v; store.save(); applyTheme(); openSettings(); },
  expert: () => { store.d.prefs.expert = !store.d.prefs.expert; store.save(); if (G) render(); },
  mode: b => { const P = store.d.prefs, k = b.dataset.v; P[k] = !P[k]; if (P[k] && k === 'coach') P.irl = false; if (P[k] && k === 'irl') { P.coach = false; P.v3d = true; if (store.d.tc === '0') { store.d.tc = '10+0'; toast('Temps réglé sur 10 minutes chacun.'); } } store.save(); renderHome(); },
  v3d: () => { store.d.prefs.v3d = !store.d.prefs.v3d; store.save(); apply3d(); },
  press: pressClock, resume: resumeGame, forget: () => { dropSaved(); renderHome(); },
  rethink: () => { closeModal(); G.risky = null; render(); },
  riskIt: () => { const mv = G?.risky; closeModal(); G.risky = null; if (mv && canPlay()) playMove(mv); },
  hintGame: askHint, undoMove, vision: () => { G.vision = !G.vision; if (G.vision) G.hint = null; render(); },
  lesson: b => learn.lesson(b), notes: () => learn.notes(), noteShow: () => learn.noteShow(), noteAgain: () => learn.noteAgain(),
  postcard: makePostcard,
  retry: () => startRetry(),
  retryAgain: () => startRetry(),
  retryStop: () => { if (G) { G.retry = null; render(); } },
  theme: b => { store.d.theme = b.dataset.v; store.save(); applyTheme(); openSettings(); },
  accent: b => { store.d.prefs.accent = b.dataset.v; store.save(); applyTheme(); openSettings(); },
  settings: () => openSettings(),
  scnAlt: () => startScenario('alt'),
  scnNext: () => startScenario('next'),
  scnToggle: () => { const S = G?.scn; if (!S) return; if (S.playing) { S.playing = false; clearTimeout(S.timer); renderReview(); } else playScenario(); },
  scnPrev: () => scnStep(-1),
  scnFwd: () => scnStep(1),
  scnClose: () => stopScenario(),
  bot: b => startBot(+b.dataset.i),
  host: hostGame,
  cancelHost: () => { closeOnline(); closeModal(); },
  copyLink: () => { navigator.clipboard?.writeText(hostLink).then(() => toast('Lien copié !'), () => toast('Copie impossible : sélectionne le lien.')); },
  shareLink: () => navigator.share?.({ title: 'Défi ChessM', text: 'Je te défie sur ChessM ♟️', url: hostLink }).catch(() => {}),
  join: b => join(b.dataset.id),
  first: () => goto(0),
  prev: () => G?.scn ? scnStep(-1) : goto(G ? G.viewPly - 1 : 0),
  next: () => G?.scn ? scnStep(1) : goto(G ? G.viewPly + 1 : 0),
  last: () => goto(G ? G.chess.history().length : 0),
  goto: b => goto(+b.dataset.ply),
  flip: () => { if (!G) return; board.setOrientation(other(board.orientation)); render(); },
  resign: () => resign(false), resignYes: () => { closeModal(); resign(true); }, quitYes: () => { closeModal(); resign(true); goHome(); },
  camera: () => { board.setView(!board.topView); renderCamera(); }, lessonView: () => learn.view(), turnBoard: () => learn.turnBoard(), turnOk: () => learn.turnOk(),
  abort: () => { if (G && !G.over) { G.over = true; dropSaved(); goHome(); } },
  draw: () => { if (G && !G.over && G.connected) { online.send({ t: 'draw-offer' }); toast('Nulle proposée'); } },
  drawYes: () => { closeModal(); online?.send({ t: 'draw-yes' }); endGame('draw', 'par accord mutuel'); },
  drawNo: () => { closeModal(); online?.send({ t: 'draw-no' }); },
  rematch,
  rematchYes: () => { closeModal(); online?.send({ t: 'rematch-yes' }); if (online?.isHost && G) hostStart(other(G.myColor), G.opp.name); },
  rematchNo: () => { closeModal(); online?.send({ t: 'rematch-no' }); },
  review: () => { closeModal(); startAnalysis(); },
  pz: b => { if (G && !G.over && G.chess.history().length >= 2) return goHome(); learn.close(); closeModal(); closeOnline(); G = null; puzzles.open(b.dataset.mode); },
  pzHint: () => puzzles.hint(),
  pzSolution: () => puzzles.giveUp(),
  pzNext: () => puzzles.next(),
  pzSkip: () => puzzles.skip(),
  install: () => { if (installEvt) { installEvt.prompt(); installEvt = null; renderInstall(); } else modal(`<div class="end-icon">${ic('smartphone')}</div><h2>Installer ChessM</h2><p>Sur iPhone : touche <b>Partager</b> ${ic('share-2')} puis <b>« Sur l'écran d'accueil »</b>.</p><p>Sur Android : menu <b>⋮</b> puis <b>« Installer l'application »</b>.</p><button class="btn" data-act="closeModal">OK</button>`); },
  closeModal
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  unlockAudio();
  ACT[b.dataset.act]?.(b, e);
});
document.addEventListener('pointerdown', unlockAudio, { once: true });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').classList.contains('hidden') && modalDismissable()) { closeModal(); return; }
  if (!G || e.target.tagName === 'INPUT' || !$('#modal').classList.contains('hidden')) return;
  if (e.key === ' ' && G.pending) { e.preventDefault(); pressClock(); return; }
  const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last' }[e.key];
  if (k) { e.preventDefault(); ACT[k](); }
});
$('#nameInput').addEventListener('change', e => { store.d.name = cleanName(e.target.value); store.save(); renderHome(); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && modalDismissable()) closeModal(); });

function openSettings() {
  const P = store.d.prefs, d = store.d;
  const tog = (k, label, desc, val) => `<label class="tog"><input type="checkbox" data-pref="${k}" ${val ? 'checked' : ''}><span class="knob"></span><span class="tl"><b>${label}</b><small>${desc}</small></span></label>`;
  const top = $('#modalBox .settings-modal') && !$('#modal').classList.contains('hidden') ? $('#modalBox').scrollTop : 0;
  modal(`<div class="settings-modal"><h2>Paramètres</h2>
    <h3>Univers</h3><div class="world-row">${worldButtons()}</div>
    <h3>Pièces</h3>
    <div class="chips">${[['world', 'De l\'univers'], ['classic', 'Classiques']].map(([k, l]) => `<button class="chip-btn ${P.pieces === k ? 'on' : ''}" data-act="pieces" data-v="${k}">${l}</button>`).join('')}</div>
    <h3>Cases du plateau</h3>
    <div class="chips">${THEMES.map(([k, l, a, b]) => `<button class="chip-btn ${d.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}">${a ? `<i class="sw" style="--a:${a};--b:${b}"></i>` : ''}${l}</button>`).join('')}</div>
    <h3>Couleur des boutons</h3>
    <div class="swatches"><button class="swatch auto ${P.accent === 'auto' ? 'on' : ''}" data-act="accent" data-v="auto">De l'univers</button>${ACCENTS.map(([n, c]) => `<button class="swatch ${P.accent.toLowerCase() === c ? 'on' : ''}" data-act="accent" data-v="${c}" title="${n}" aria-label="${n}" style="--c:${c}"></button>`).join('')}
      <label class="swatch custom ${P.accent === 'auto' || ACCENTS.some(a => a[1] === P.accent.toLowerCase()) ? '' : 'on'}" title="Couleur libre"><input type="color" id="accentPick" value="${P.accent === 'auto' ? cssVar('--acc') : P.accent}" aria-label="Couleur libre"></label></div>
    <h3>Vue</h3>
    ${tog('v3d', 'Plateau réel', 'En 3D. Glisse à côté des pièces pour tourner autour', P.v3d)}
    <h3>Analyse</h3>
    ${tog('expert', 'Détails techniques', 'Notation, évaluation chiffrée et précision', P.expert)}
    <h3>Son et voix</h3>
    ${tog('sound', 'Effets sonores', 'Bruit des pièces et jingles', d.sound)}
    ${tog('voice', 'Voix', '« Échec ! », « En passant ! »…', P.voice)}
    ${tog('callouts', 'Annonces à l\'écran', 'Texte animé sur l\'échiquier', P.callouts)}
    <h3>Animations</h3>
    ${tog('anim', 'Animations des pièces', 'Glissement et rebond', P.anim)}
    ${tog('fx', 'Effets visuels', 'Confettis et secousses', P.fx)}
    <button class="btn primary wide" data-act="closeModal">Terminé</button></div>`);
  $('#modalBox').scrollTop = top;
  $('#accentPick').addEventListener('input', e => { P.accent = e.target.value; store.save(); applyTheme(); });
  $('#accentPick').addEventListener('change', () => openSettings());
  $('#modalBox').querySelectorAll('[data-pref]').forEach(i => i.addEventListener('change', () => {
    if (i.dataset.pref === 'sound') store.d.sound = i.checked; else P[i.dataset.pref] = i.checked;
    store.save(); applyTheme(); renderHome(); apply3d(); if (G) render();
    if (i.dataset.pref === 'voice' && i.checked) speak('Voix activée');
  }));
}
window.addEventListener('resize', () => { if (G?.analysis) drawGraph(); drawSpark(); });
window.addEventListener('hashchange', joinFromHash);
window.addEventListener('pagehide', () => { saveGame(); closeOnline(); });

// Pendule
let lastLow = 0;
setInterval(() => {
  if (!G || G.over || !G.tc.base || !G.clockRunning) return;
  const now = performance.now(), t = clockSide();
  G.clock[t] -= now - G.lastTick; G.lastTick = now;
  if (G.clock[t] <= 0) {
    G.clock[t] = 0;
    if (G.mode === 'bot' || t === G.myColor) {
      if (G.mode === 'online') online?.send({ t: 'flag' });
      timeout(t);
    }
  }
  if (t === G.myColor && G.clock[t] < 10000 && now - lastLow > 1000 && G.clock[t] > 0) { lastLow = now; play('low'); }
  renderClocks();
}, 100);

const learn = createLearn({ $, store, engine, showScreen, engineError, refresh3d: () => apply3d(), toast });
const puzzles = createPuzzles({ $, store, toast, showScreen, modal, onChange: () => renderHome() });

// Appli installable (PWA)
let installEvt = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function renderInstall() { $('#installBtn').classList.toggle('hidden', standalone); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderInstall(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Quand une nouvelle version prend le relais : rechargement automatique (seulement à l'accueil, jamais en partie)
  const hadController = !!navigator.serviceWorker.controller;
  let pendingReload = false;
  const tryReload = () => { if (pendingReload && document.body.dataset.screen === 'home' && $('#modal').classList.contains('hidden')) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) { pendingReload = true; tryReload(); } });
  document.addEventListener('click', () => setTimeout(tryReload, 50));
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
renderInstall();

if (location.search.includes('debug')) window.__dbg = { get G() { return G; }, get PZ() { return puzzles.state; }, get L() { return learn.state; }, get board() { return board; } };

applyTheme();
renderHome();
joinFromHash();
if (!store.d.welcomed && !location.hash) welcome();
