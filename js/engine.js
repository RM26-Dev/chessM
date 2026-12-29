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

// Force des bots : [elo, profondeur, dispersion en centipions, part de coups au hasard]
// Mesurée en parties contre Maia 1100, 1500 et 1900, sur l'échelle Lichess en cadence rapide
const FORCE = [[210, 1, 400, .5], [470, 1, 300, .3], [820, 2, 200, .15], [1250, 2, 110, .09], [1420, 3, 80, .06], [1600, 4, 60, .04], [1780, 5, 45, .025], [1950, 6, 35, .012], [2280, 8, 25, .004], [2790, 10, 15, 0]];
export function force(elo) {
  const i = Math.max(1, FORCE.findIndex(f => f[0] >= elo)), a = FORCE[i - 1], b = FORCE[i], t = Math.max(0, Math.min(1, (elo - a[0]) / (b[0] - a[0])));
  const [d, T, r] = [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t);
  return { d, T, r };
}

// Coup d'un bot : un des cinq meilleurs coups, choisi d'autant plus près du premier que le niveau est haut
export async function botMove(engine, fen, bot, timeLeft) {
  const cap = timeLeft != null ? Math.max(60, timeLeft / 25) : Infinity;
  if (bot.elo >= 3000) return (await engine.search(fen, { movetime: Math.round(Math.min(1500, cap)), options: { UCI_LimitStrength: false } })).bestmove;
  const { d, T, r: slip } = bot.force || force(bot.elo), legal = new Chess(fen).moves({ verbose: true });
  if (!legal.length) return null;
  if (Math.random() < slip) return legal[Math.floor(Math.random() * legal.length)].lan;
  // Une profondeur de 4,3 : quatre demi-coups, et cinq trois fois sur dix
  const depth = Math.floor(d) + (Math.random() < d % 1 ? 1 : 0);
  const r = await engine.search(fen, { depth, movetime: Math.round(Math.min(1500, cap)), multipv: 5, fresh: true, options: { UCI_LimitStrength: false } });
  if (!r.lines.length) return r.bestmove || legal[0].lan;
  const sc = l => l.mate != null ? (l.mate > 0 ? 10000 - l.mate : -10000 - l.mate) : l.cp;
  const best = sc(r.lines[0]), ws = r.lines.map(l => Math.exp(-(best - sc(l)) / T));
  let x = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ws.length; i++) { x -= ws[i]; if (x <= 0) return r.lines[i].pv[0]; }
  return r.lines[0].pv[0];
}
