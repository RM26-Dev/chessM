// Mascotte et réactions : uniquement ce qui se voit sur l'échiquier, jamais l'avis du moteur
import { drawChar } from './avatar.js?v=12';
const pick = l => l[Math.floor(Math.random() * l.length)];
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const SAY = {
  start: ['C\'est parti !', 'Je te regarde jouer.', 'On va bien s\'amuser.', 'Prends ton temps.'],
  bigwin: ['Oh, joli butin !', 'Et hop, dans la poche !', 'Quelle prise !'], win: ['Miam !', 'Bien attrapé.', 'Une de moins !'],
  bigloss: ['Aïe aïe aïe…', 'Oh non !', 'Ça, ça pique.'], loss: ['Mince.', 'On va la venger.', 'Pas grave !'],
  check: ['Échec ! Tremble, petit roi.', 'En plein sur le roi !'], checked: ['Attention, ton roi !', 'Oh là, on nous attaque !'],
  castle: ['Bien au chaud, le roi.', 'Le roi est à l\'abri.'], promo: ['Un pion devenu grand !', 'J\'en étais sûr !'],
  low: ['Vite, vite, vite !', 'Le temps file !'], idle: ['Zzz…', 'Je pique un petit somme.'], won: ['On a gagné ! On a gagné !', 'Champion !'], lost: ['La prochaine sera la bonne.', 'On apprend à chaque fois.'], draw: ['Égalité, pas mal !'], poke: ['Hihi, ça chatouille !', 'Coucou !', 'Concentre-toi !', 'Je suis avec toi.']
};
const MOOD = { start: 'joie', bigwin: 'amour', win: 'joie', bigloss: 'choc', loss: 'triste', check: 'malin', checked: 'choc', castle: 'joie', promo: 'amour', low: 'stress', idle: 'dodo', won: 'amour', lost: 'triste', draw: 'joie', poke: 'joie' };
// Répliques des adversaires, vues de leur côté
const FOE = {
  bigwin: ['Merci pour le cadeau !', 'Je prends !'], bigloss: ['Aïe, bien vu.', 'Oh non, pas elle !'], check: ['Échec !', 'Attention à ton roi.'], checked: ['Hé, doucement !', 'Je sors de là.'],
  start: ['Bonne partie !', 'Bonne chance !', 'À nous deux.'], won: ['Bien joué quand même !', 'Belle partie.'], lost: ['Bravo, bien joué !', 'Tu m\'as eu.'], draw: ['Match serré !']
};
const FOEMOOD = { bigwin: 'joie', bigloss: 'choc', check: 'malin', checked: 'stress', start: 'joie', won: 'joie', lost: 'triste', draw: 'joie' };

// Ce qui vient de se passer, vu par le joueur mine
export function eventOf(m, chess, mine) {
  const me = m.color === mine, v = VAL[m.captured] || 0;
  if (chess.inCheck() && !chess.isCheckmate()) return me ? 'check' : 'checked';
  if (m.promotion) return me ? 'promo' : 'bigloss';
  if (v >= 5) return me ? 'bigwin' : 'bigloss';
  if (v >= 3) return me ? 'win' : 'loss';
  if (/[kq]/.test(m.flags) && me) return 'castle';
  return null;
}
const FLIP = { bigwin: 'bigloss', bigloss: 'bigwin', check: 'checked', checked: 'check', start: 'start', won: 'lost', lost: 'won', draw: 'draw' };

export function createPet({ $, store }) {
  let last = 0, timer = 0, foeT = 0, cur = '', idle = 0;
  const on = () => store.d.prefs.pet;
  function draw(mood = '', text = '') {
    const el = $('#pet'); el.classList.toggle('hidden', !on()); if (!on()) return;
    if (cur !== mood || !el.firstChild || el.dataset.k !== JSON.stringify(store.d.pet.look)) { el.innerHTML = `<button class="pet-body" data-act="petPoke" aria-label="${store.d.pet.name.replace(/"/g, '')}, ta mascotte">${drawChar(store.d.pet.look, { mood, bg: false })}</button><p class="bubble" role="presentation"></p>`; el.dataset.k = JSON.stringify(store.d.pet.look); cur = mood; }
    const b = el.querySelector('.bubble'); b.textContent = text; b.classList.toggle('show', !!text);
    el.querySelector('.pet-body').className = `pet-body ${mood ? `do-${mood}` : ''}`;
  }
  function react(ev, force) {
    clearTimeout(idle);
    if (!ev || !on()) return;
    const now = performance.now(); if (!force && now - last < 2500 && !['bigloss', 'bigwin'].includes(ev)) return; last = now;
    draw(MOOD[ev], pick(SAY[ev])); clearTimeout(timer); timer = setTimeout(() => draw(), ev === 'idle' ? 60000 : 3200);
  }
  return {
    draw, react, quiet: () => { clearTimeout(idle); clearTimeout(timer); clearTimeout(foeT); },
    think: () => { clearTimeout(idle); if (on()) idle = setTimeout(() => react('idle', true), 50000); },
    // L'adversaire réagit : humeur sur son portrait et bulle
    foe(ev, set) { const k = FLIP[ev]; if (!store.d.prefs.foeTalk || !FOE[k]) return; set(FOEMOOD[k], pick(FOE[k])); clearTimeout(foeT); foeT = setTimeout(() => set('', ''), 2800); }
  };
}
// Clignements d'yeux : un ou deux personnages visibles à la fois
setInterval(() => {
  if (document.hidden || document.body.classList.contains('no-anim') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const l = [...document.querySelectorAll('.char')].filter(c => c.offsetParent !== null || c.getClientRects().length); if (!l.length) return;
  for (let i = 0; i < 2; i++) { const c = pick(l); c.classList.add('wink'); setTimeout(() => c.classList.remove('wink'), 130); }
}, 1700);
export const EMOTES = ['Bien joué !', 'Bonne chance !', 'Oups !', 'Ha ha !', 'Merci !', 'Quelle partie !'];
