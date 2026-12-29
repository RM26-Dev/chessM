// Wrapper UCI minimal autour de Stockfish (Web Worker) + logique des bots
import { Chess } from '../lib/chess.js';

export class Engine {
  constructor(path = 'lib/stockfish-18-lite-single.js') {
    this.path = path; this.w = null; this.readyP = null; this.handler = null;
    this.q = Promise.resolve(); this.opts = {};
  }
  get ready() { return !!this._isReady; }
  start() {
    if (!this.readyP) {
      this.readyP = new Promise((res, rej) => {
        try { this.w = new Worker(this.path); } catch (e) { return rej(e); }
        this.w.onmessage = e => { const l = typeof e.data === 'string' ? e.data : ''; if (this.handler) this.handler(l); };
        this.w.onerror = e => { this._isReady = false; this.readyP = null; rej(new Error(e.message || 'Moteur indisponible')); };
        this._wait('uci', 'uciok').then(() => this._wait('isready', 'readyok')).then(() => { this._isReady = true; res(); }, rej);
      });
      this.readyP.catch(() => { this.readyP = null; });
    }
    return this.readyP;
  }
  _wait(cmd, token) {
    return new Promise(res => {
      this.handler = l => { if (l.startsWith(token)) { this.handler = null; res(l); } };
      this.w.postMessage(cmd);
    });
  }
  _run(task) { const p = this.q.then(() => this.start()).then(task); this.q = p.catch(() => {}); return p; }
  _opt(n, v) { if (this.opts[n] === v) return; this.opts[n] = v; this.w.postMessage(`setoption name ${n} value ${v}`); }
  newGame() { return this._run(() => { this.w.postMessage('ucinewgame'); return this._wait('isready', 'readyok'); }); }

  // Retourne { bestmove, lines:[{cp|mate (point de vue du trait), pv}] }
  search(fen, { depth, movetime, multipv = 1, fresh = false, options = {} } = {}) {
    return this._run(async () => {
      for (const k in options) this._opt(k, options[k]);
      this._opt('MultiPV', multipv);
      // Mémoire vidée : la force d'un bot ne dépend pas des calculs précédents
      if (fresh) this.w.postMessage('setoption name Clear Hash');
      await this._wait('isready', 'readyok');
      return new Promise(res => {
        const lines = [];
        this.handler = l => {
          if (l.startsWith('info ') && l.includes(' pv ') && !l.includes('bound')) {
            const t = l.split(' ');
            const g = k => { const i = t.indexOf(k); return i < 0 ? null : t[i + 1]; };
            const s = t.indexOf('score');
            if (s < 0) return;
            const kind = t[s + 1], val = +t[s + 2];
            lines[(+(g('multipv') || 1)) - 1] = {
              depth: +g('depth'), cp: kind === 'cp' ? val : null, mate: kind === 'mate' ? val : null,
              pv: t.slice(t.indexOf('pv') + 1)
            };
          } else if (l.startsWith('bestmove')) {
            this.handler = null;
            const bm = l.split(' ')[1];
            res({ bestmove: bm && bm !== '(none)' ? bm : null, lines: lines.filter(Boolean) });
          }
        };
        this.w.postMessage('position fen ' + fen);
        let go = 'go';
        if (depth) go += ' depth ' + depth;
        if (movetime) go += ' movetime ' + movetime;
        this.w.postMessage(go);
      });
    });
  }
}

// Force des bots : [elo, profondeur, dispersion et perte maximale en centipions, tolérance aux pièces données]
// Mesurée en parties contre Maia 1100, 1500 et 1900, sur l'échelle Lichess en cadence rapide
const FORCE = [[400, 1, 600, 1800, .8], [790, 1, 220, 700, .25], [1000, 1, 140, 450, .12], [1240, 2, 130, 400, .08], [1410, 2, 80, 300, .05], [1535, 3, 70, 250, .03], [1730, 4, 55, 200, .02], [1950, 5, 42, 160, 0], [2270, 6, 32, 130, 0], [2680, 8, 22, 90, 0]];
export function force(elo) {
  const i = Math.max(1, FORCE.findIndex(f => f[0] >= elo)), a = FORCE[i - 1], b = FORCE[i], t = Math.max(0, Math.min(1, (elo - a[0]) / (b[0] - a[0])));
  const [d, T, max, gift] = [1, 2, 3, 4].map(k => a[k] + (b[k] - a[k]) * t);
  return { d, T, max, gift };
}

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
// Pièce posée là où elle se fait prendre pour rien : un humain le voit presque toujours
function isGift(fen, uci) {
  const c = new Chess(fen); let m; try { m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return false; }
  const v = VAL[m.promotion || m.piece] - (m.captured ? VAL[m.captured] : 0), foe = c.attackers(m.to, c.turn());
  if (v < 2 || m.piece === 'k' || !foe.length) return false;
  const held = c.attackers(m.to, m.color).length > 0, low = Math.min(...foe.map(q => VAL[c.get(q).type]));
  return held ? low < VAL[m.promotion || m.piece] - 1 : true;
}

// Coup d'un bot : jamais au hasard. Il hésite entre des coups jouables, et se trompe surtout en ratant une menace
export async function botMove(engine, fen, bot, timeLeft) {
  const cap = timeLeft != null ? Math.max(60, timeLeft / 25) : Infinity;
  if (bot.elo >= 3000) return (await engine.search(fen, { movetime: Math.round(Math.min(1500, cap)), options: { UCI_LimitStrength: false } })).bestmove;
  const { d, T, max, gift } = bot.force || force(bot.elo);
  // Une profondeur de 4,3 : quatre demi-coups, et cinq trois fois sur dix
  const depth = Math.floor(d) + (Math.random() < d % 1 ? 1 : 0);
  const r = await engine.search(fen, { depth, movetime: Math.round(Math.min(1500, cap)), multipv: d < 5 ? 14 : 6, fresh: true, options: { UCI_LimitStrength: false } });
  if (!r.lines.length) return r.bestmove;
  const sc = l => l.mate != null ? (l.mate > 0 ? 10000 - l.mate : -10000 - l.mate) : l.cp;
  const best = sc(r.lines[0]); if (r.lines[0].mate === 1) return r.lines[0].pv[0];
  const pool = r.lines.filter(l => best - sc(l) <= max), ws = pool.map((l, i) => Math.exp(-(best - sc(l)) / T) * (i && isGift(fen, l.pv[0]) ? gift : 1));
  let x = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ws.length; i++) { x -= ws[i]; if (x <= 0) return pool[i].pv[0]; }
  return pool[0].pv[0];
}
