// Relecture des données enregistrées : un bloc abîmé est remis à zéro sans toucher aux autres
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = v => typeof v === 'number' && Number.isFinite(v);
const count = (v, d = 0) => (num(v) && v >= 0 ? Math.floor(v) : d);
const PREF_OK = {
  side: ['left', 'right', 'below'], sidew: ['s', 'm', 'l'], tint: ['btn', 'ui', 'all'], input: ['both', 'tap', 'drag'],
  coords: ['in', 'out', 'off'], noticeAt: ['top', 'center']
};
const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function cleanSave(raw, { defaults, worlds, cups, bots, tcs, cats }) {
  if (!obj(raw)) return {};
  const d = { ...raw }, drop = (k, ok) => { if (k in d && !ok(d[k])) delete d[k]; };
  drop('name', v => typeof v === 'string' && v.trim()); drop('color', v => ['w', 'b', 'r'].includes(v)); drop('theme', v => typeof v === 'string');
  drop('sound', v => typeof v === 'boolean'); drop('tc', v => tcs.includes(v)); drop('tab', v => ['play', 'learn', 'puzzles', 'friend', 'profile'].includes(v));
  drop('bot', v => Number.isInteger(v) && v >= 0 && v < bots); drop('duo', v => typeof v === 'string');
  for (const k of ['games', 'w', 'd', 'l', 'elo']) drop(k, num);
  for (const k of ['card', 'pet', 'stats', 'ratings', 'daily', 'best', 'school', 'prefs', 'cupBest']) drop(k, obj);
  if (d.ratings) for (const k of Object.keys(d.ratings)) {
    const r = d.ratings[k];
    if (!cats.includes(k) || !obj(r) || ![r.r, r.rd, r.vol, r.n].every(num)) delete d.ratings[k];
    else if (!Array.isArray(r.hist)) r.hist = [Math.round(r.r)]; else r.hist = r.hist.filter(num);
  }
  if (d.stats) { const s = d.stats, c = obj(s.cups) ? s.cups : {}; d.stats = { wins: count(s.wins), mates: count(s.mates), online: count(s.online), pre: count(s.pre), beat: count(s.beat), cups: Object.fromEntries(Object.keys(cups).filter(k => count(c[k])).map(k => [k, count(c[k])])) }; }
  if (d.daily) d.daily = { last: d.daily.last ?? null, streak: count(d.daily.streak), best: count(d.daily.best), done: obj(d.daily.done) ? d.daily.done : {} };
  drop('titles', Array.isArray);
  drop('history', Array.isArray); if (d.history) d.history = d.history.filter(g => obj(g) && typeof g.moves === 'string' && ['w', 'b'].includes(g.my) && num(g.t));
  drop('notes', Array.isArray); if (d.notes) d.notes = d.notes.filter(n => obj(n) && typeof n.fen === 'string' && num(n.box) && num(n.due));
  const c = d.cup, last = obj(c) && Array.isArray(c.rounds) && c.rounds.at(-1);
  if (c && !(typeof c.id === 'string' && Object.hasOwn(cups, c.id) && last && c.rounds.length <= 4 && c.rounds.every((r, i) => Array.isArray(r) && r.length === 8 >> i && r.every(x => Number.isInteger(x) && x >= -1 && x < 7)) && c.rounds[0].includes(-1) && (c.out || c.won || last.includes(-1)))) d.cup = null;
  if (d.cup) d.cup.draws = count(d.cup.draws);
  const s = d.saved;
  if (s && !(obj(s) && Array.isArray(s.moves) && s.moves.length && s.moves.every(m => typeof m === 'string') && ['w', 'b'].includes(s.my) && (obj(s.foe) ? typeof s.foe.name === 'string' && num(s.foe.elo) : Number.isInteger(s.bot) && s.bot >= 0 && s.bot < bots) && obj(s.clock) && num(s.clock.w) && num(s.clock.b))) d.saved = null;
  if (d.saved?.cup && !d.cup) d.saved = null;
  if (d.saved && !Array.isArray(d.saved.times)) d.saved.times = [];
  if (d.prefs) {
    const p = d.prefs = { ...d.prefs };
    for (const k in defaults) if (k in p && (typeof p[k] !== typeof defaults[k] || (typeof p[k] === 'number' && !Number.isFinite(p[k])))) delete p[k];
    for (const k in PREF_OK) if (k in p && !PREF_OK[k].includes(p[k])) delete p[k];
    for (const k of ['lite', 'dark']) if (k in p && !color(p[k])) delete p[k];
    if (p.accent && p.accent !== 'auto' && !color(p.accent)) delete p.accent;
    if (p.world !== undefined && !(typeof p.world === 'string' && Object.hasOwn(worlds, p.world))) delete p.world;
  }
  return d;
}
