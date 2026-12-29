// Tournois à élimination directe : quart, demi-finale, finale
import { avatarHtml, castOf } from './avatar.js?v=13';
import { ic } from './ui.js?v=13';

export const CUPS = {
  jardin: { name: 'Coupe du Jardin', sub: 'Pour débuter en douceur', tc: '10+0', col: ['#ffcf5a', '#4fae6a'], foes: [['Pousse', 400], ['Lili', 450], ['Gaston', 550], ['Noé', 650], ['Lucie', 700], ['Rosa', 800], ['Marc', 950]] },
  ville: { name: 'Coupe de la Ville', sub: 'Des joueurs qui punissent les oublis', tc: '5+0', col: ['#dfe6f1', '#3d8bff'], foes: [['Marc', 1000], ['Zoé', 1050], ['Hugo', 1100], ['Inès', 1200], ['Malik', 1300], ['Jeanne', 1400], ['Karim', 1500]] },
  royale: { name: 'Coupe Royale', sub: 'Niveau club, il faut un plan', tc: '5+0', col: ['#ffc21a', '#c2264b'], foes: [['Karim', 1500], ['Aïcha', 1550], ['Bruno', 1650], ['Mei', 1750], ['Sofia', 1800], ['Oscar', 1900], ['Viktor', 2100]] },
  legendes: { name: 'Coupe des Légendes', sub: 'Les meilleurs, sans pitié', tc: '3+2', col: ['#c9a7ff', '#5b2bb8'], foes: [['Viktor', 2100], ['Nadia', 2200], ['Elio', 2300], ['Alex', 2500], ['Freya', 2600], ['Orion', 2800], ['Titan', 3200]] }
};
export const ROUNDS = ['Quart de finale', 'Demi-finale', 'Finale'];
const ME = -1;
export const trophy = (c, cls = '') => `<svg class="trophy ${cls}" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#2a1438" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"><path d="M28 24H12c-2 18 8 30 22 31M72 24h16c2 18-8 30-22 31" fill="none" stroke-width="10"/><path d="M28 24H12c-2 18 8 30 22 31M72 24h16c2 18-8 30-22 31" fill="none" stroke="${c[0]}" stroke-width="4"/><path d="M26 12h48c2 30-6 50-24 50S24 42 26 12z" fill="${c[0]}"/><path d="M44 62h12v14H44z" fill="${c[0]}"/><path d="M30 76h40l5 14H25z" fill="${c[1]}"/></g><path d="M34 19c0 16 3 28 10 34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><path d="M50 24l4 8.500 9.300 1-6.900 6.300 2 9.200-8.400-4.700-8.400 4.700 2-9.200-6.900-6.300 9.300-1z" fill="${c[1]}"/></svg>`;

export function createCup({ $, store, modal, me, plural }) {
  const cur = () => store.d.cup;
  const foe = i => { const [name, elo] = CUPS[cur().id].foes[i]; return { name, elo }; };
  const shuffle = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // Le premier adversaire est toujours parmi les plus accessibles
  function enter(id) { const first = Math.floor(Math.random() * 3), rest = shuffle([0, 1, 2, 3, 4, 5, 6].filter(i => i !== first)); store.d.cup = { id, rounds: [[ME, first, ...rest]], draws: 0 }; store.save(); render(); }
  const round = () => cur().rounds.length - 1;
  const rival = () => { const r = cur().rounds.at(-1), k = r.indexOf(ME); return k < 0 || r.length < 2 ? null : foe(r[k ^ 1]); };
  const alive = () => !!cur() && !cur().out && !cur().won;
  // Résultat du joueur, puis tirage des autres matchs selon les niveaux
  function settle(win) {
    const c = cur(); if (!alive()) return;
    const r = c.rounds.at(-1), next = [];
    for (let i = 0; i < r.length; i += 2) {
      const [a, b] = [r[i], r[i + 1]];
      if (a === ME || b === ME) next.push(win ? ME : a === ME ? b : a);
      else next.push(Math.random() < 1 / (1 + 10 ** ((foe(b).elo - foe(a).elo) / 400)) ? a : b);
    }
    c.rounds.push(next); c.draws = 0;
    if (!win) { c.out = r.length; let l = next; while (l.length > 1) { const n = []; for (let i = 0; i < l.length; i += 2) n.push(Math.random() < 1 / (1 + 10 ** ((foe(l[i + 1]).elo - foe(l[i]).elo) / 400)) ? l[i] : l[i + 1]); c.rounds.push(l = n); } }
    else if (next.length === 1) { c.won = true; const S = store.d.stats.cups; S[c.id] = (S[c.id] || 0) + 1; }
    const best = store.d.cupBest ||= {}, reach = c.won ? 4 : c.rounds.findIndex(x => !x.includes(ME)); best[c.id] = Math.max(best[c.id] || 0, reach);
    store.save();
  }
  function bracket() {
    const c = cur(), cols = [4, 2, 1].map((n, k) => { const r = c.rounds[k] || []; return `<div class="br-col"><h3>${['Quarts', 'Demi-finales', 'Finale'][k]}</h3><div class="br-list">${Array.from({ length: n }, (_, i) => `<div class="br-match">${[r[i * 2], r[i * 2 + 1]].map(x => { if (x == null) return '<span class="br-p empty">À venir</span>'; const p = x === ME ? { name: store.d.name, elo: '' } : foe(x), nxt = c.rounds[k + 1], st = nxt ? (nxt.includes(x) ? 'in' : 'out') : ''; return `<span class="br-p ${x === ME ? 'me' : ''} ${st}">${avatarHtml(x === ME ? store.d.card.look : castOf(p.name))}<b>${me.esc(p.name)}</b><small>${p.elo}</small></span>`; }).join('')}</div>`).join('')}</div></div>`; });
    const w = c.rounds[3]?.[0]; cols.push(`<div class="br-col br-win">${trophy(CUPS[c.id].col)}<b>${w == null ? 'Vainqueur' : w === ME ? me.esc(store.d.name) : foe(w).name}</b></div>`);
    return `<div class="bracket">${cols.join('')}</div>`;
  }
  const BEST = ['Jamais joué', 'Quart de finale', 'Demi-finale', 'Finale', 'Vainqueur'];
  function render() {
    const c = cur(), el = $('#cups'); if (!el) return;
    const live = c ? `<section class="panel cup-live"><div class="cup-head">${trophy(CUPS[c.id].col)}<div><h2>${CUPS[c.id].name}</h2><p class="muted">${c.won ? 'Tu as gagné le tournoi !' : c.out ? `Éliminé en ${ROUNDS[{ 8: 0, 4: 1, 2: 2 }[c.out]].toLowerCase()}. Retente ta chance quand tu veux.` : `${ROUNDS[round()]} contre ${rival().name}, niveau ${rival().elo}.${c.draws ? ' La dernière partie était nulle, on rejoue.' : ''}`}</p></div>
      <div class="btn-row">${alive() ? `<button class="btn primary" data-act="cupPlay">${ic('swords')} Jouer</button><button class="btn" data-act="cupQuit">Abandonner</button>` : `<button class="btn primary" data-act="cupEnter" data-v="${c.id}">Rejouer cette coupe</button><button class="btn" data-act="cupClear">Fermer</button>`}</div></div>${bracket()}</section>` : '';
    el.innerHTML = live + `<div class="cup-grid">${Object.entries(CUPS).filter(([id]) => id !== c?.id).map(([id, k]) => { const n = store.d.stats.cups[id] || 0; return `<article class="cup" style="--c1:${k.col[0]};--c2:${k.col[1]}"><div class="cup-art">${trophy(k.col)}</div><div class="cup-txt"><h2>${k.name}</h2><p>${k.sub}</p><p class="cup-meta">Niveaux ${k.foes[0][1]} à ${k.foes[6][1]}, ${k.tc.replace('+0', ' min').replace('+2', ' min + 2 s')}</p><p class="cup-meta"><b>${n ? plural(n, 'trophée') : BEST[store.d.cupBest?.[id] || 0]}</b></p><button class="btn ${alive() ? '' : 'primary'}" data-act="cupEnter" data-v="${id}">S'inscrire</button></div></article>`; }).join('')}</div>`;
  }
  return { cur, enter, rival, round, alive, settle, render, drawn: () => { cur().draws++; store.save(); }, clear: () => { store.d.cup = null; store.save(); render(); }, tc: () => CUPS[cur().id].tc, info: () => CUPS[cur().id] };
}
