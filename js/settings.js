// Paramètres : rubriques et échiquier d'aperçu mis à jour en direct
import { Board } from './board.js?v=12';
import { WORLDS, worldPreview } from './worlds.js?v=12';
import { ic } from './ui.js?v=12';

export const DEFAULTS = {
  accent: 'auto', tint: 'all', anim: true, speed: 'normal', pieces: 'world',
  fx: true, ring: true, trail: true, page: true, click: true, amb: true, intro: true, endfx: true, foeTalk: true, pet: true, emotes: true,
  duoTurn: false, lowfx: true, lowAt: 20, side: 'right', sidew: 'm', times: true, noticeAt: 'top', premany: true, psize: 94, deco: false, coords: 'in', bsize: 100, sqb: 100, sqc: 100, lite: '#eeeed2', dark: '#6f8f5c',
  showLast: true, dests: true, input: 'both', premove: true, retake: false, queen: false, askResign: true, why: true, notice: true,
  voice: true, vvol: 90, volume: 100, low: true, expert: false,
  light3d: 100, contrast3d: 100, tilt: 58, skin3d: 'world', decor: false, hq: true
};
const THEMES = [['auto', 'De l\'univers'], ['bois', 'Noyer', '#f0d9b5', '#a97b58'], ['vert', 'Jade', '#eeeed2', '#6f8f5c'], ['bleu', 'Ardoise', '#dee3e6', '#788fa0'], ['bronze', 'Bronze', '#e9dcc3', '#a88a62'], ['nuit', 'Nuit', '#cfcbc1', '#707b8c'], ['marbre', 'Marbre', '#ebe8e1', '#a19c92'], ['rubis', 'Rubis', '#f1e2de', '#b0646b'], ['perso', 'Mes couleurs']];
const ACCENTS = [['Laiton', '#b8975a'], ['Or', '#d4af37'], ['Rubis', '#e0245e'], ['Grenat', '#b4233c'], ['Émeraude', '#2fbf71'], ['Saphir', '#3b82f6'], ['Améthyste', '#9b6bdf'], ['Cuivre', '#c8784a']];
const TABS = [['look', 'Univers'], ['board', 'Plateau'], ['play', 'Partie'], ['place', 'Disposition'], ['fx', 'Animations'], ['v3d', 'Vue 3D'], ['sound', 'Son']];
// Ambiances : un réglage d'ensemble, chaque détail reste modifiable ensuite
const ALL = { fx: true, ring: true, trail: true, page: true, click: true, amb: true, intro: true, endfx: true, foeTalk: true, pet: true, emotes: true, anim: true, speed: 'normal', notice: true };
export const MOODS = {
  famille: ['Famille', 'Tous les effets, la mascotte et les réactions', { ...ALL, expert: false, world: 'fete' }],
  equilibre: ['Équilibré', 'Des effets discrets, sans scène plein écran', { ...ALL, trail: false, amb: false, intro: false, endfx: false, foeTalk: false }],
  competition: ['Compétition', 'Plateau sobre, rien ne bouge pour rien', { ...Object.fromEntries(Object.keys(ALL).map(k => [k, false])), world: 'club', anim: true, speed: 'fast', retake: true, expert: true }]
};
const dim = h => [1, 3, 5].reduce((s, i) => s + parseInt(h.slice(i, i + 2), 16), 0) < 210;
const near = (a, b) => { const l = h => [1, 3, 5].reduce((s, i, k) => s + (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 * [.2126, .7152, .0722][k], .05), [x, y] = [l(a), l(b)].sort((p, q) => q - p); return x / y < 1.45; };
export const moodOf = p => Object.keys(MOODS).find(k => Object.entries(MOODS[k][2]).every(([a, b]) => a === 'world' || p[a] === b));
const DEMO = 'r2q1rk1/bpp2ppp/p1npbn2/4p3/4P3/1BPP1N1P/PP1N1PP1/R1BQR1K1 w - - 0 11';

export function createSettings({ $, store, modal, onChange, onWorld, onCheck, cssVar }) {
  let tab = 'look', box = null, bd = null;
  const P = () => store.d.prefs;

  const tog = (k, label, desc, val = P()[k]) => `<label class="tog"><input type="checkbox" data-pref="${k}" ${val ? 'checked' : ''}><span class="knob"></span><span class="tl"><b>${label}</b>${desc ? `<small>${desc}</small>` : ''}</span></label>`;
  const pick = (k, label, list, val = P()[k]) => `<div class="field"><h3>${label}</h3><div class="chips">${list.map(([v, l]) => `<button class="chip-btn ${val === v ? 'on' : ''}" aria-pressed="${val === v}" data-act="setPref" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const slide = (k, label, min, max, step = 5, unit = ' %') => `<label class="range"><span><b>${label}</b><output>${P()[k]}${unit}</output></span><input type="range" data-pref="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${P()[k]}"></label>`;

  const VIEW = {
    board: () => `<h3>Couleurs des cases</h3>
      <div class="sq-row">${THEMES.map(([k, l, a, b]) => { const [x, y] = k === 'auto' ? WORLDS[P().world].squares : k === 'perso' ? [P().lite, P().dark] : [a, b]; return `<button class="sq-btn ${store.d.theme === k ? 'on' : ''}" aria-pressed="${store.d.theme === k}" data-act="theme" data-v="${k}"><i style="--a:${x};--b:${y}"></i>${l}</button>`; }).join('')}</div>
      ${store.d.theme === 'perso' ? `<div class="two"><label class="color">Cases claires<input type="color" data-pref="lite" value="${P().lite}"></label><label class="color">Cases foncées<input type="color" data-pref="dark" value="${P().dark}"></label></div>${near(P().lite, P().dark) ? '<p class="warn-line">Ces deux couleurs se ressemblent trop : les cases seront difficiles à distinguer.</p>' : dim(P().lite) ? '<p class="warn-line">Ces couleurs sont très foncées : les pièces noires se verront mal.</p>' : ''}` : ''}
      ${slide('sqb', 'Luminosité des cases', 70, 130)}${slide('sqc', 'Contraste des cases', 70, 150)}
      <h3>Pièces</h3><div class="picks sets">${[['world', 'De l\'univers', P().world], ...Object.entries(WORLDS).filter(([k]) => k !== 'club').map(([k, w]) => [k, w.label, k]), ['tournoi', 'Tournoi', 'club'], ['classic', 'Noir et blanc', 'club']].map(([v, l, pv]) => `<button class="pick ${P().pieces === v ? 'on' : ''}" aria-pressed="${P().pieces === v}" data-act="setPref" data-k="pieces" data-v="${v}">${worldPreview(pv)}<span>${l}</span></button>`).join('')}</div>
      ${slide('psize', 'Taille des pièces', 80, 100, 2)}
      ${pick('coords', 'Lettres et chiffres', [['in', 'Dans les cases'], ['out', 'Autour'], ['off', 'Masqués']])}
      ${tog('showLast', 'Surligner le dernier coup')}${tog('dests', 'Montrer les cases possibles')}${tog('deco', 'Motifs sur les cases', 'Le décor de l\'univers, moins lisible en partie rapide')}`,
    play: () => `${tog('premove', 'Coup d\'avance', 'Prépare ton coup pendant que l\'adversaire réfléchit. Il part tout seul, ou s\'annule s\'il n\'est plus possible')}
      ${tog('premany', 'Plusieurs coups d\'avance', 'Prépare toute une suite. Clic droit, Échap ou une case vide pour annuler')}
      ${tog('retake', 'Coup d\'avance sur ses propres pièces', 'Pour reprendre aussitôt si ta pièce est capturée')}
      ${tog('queen', 'Promotion directe en dame', 'Sans demander quelle pièce choisir')}
      ${pick('input', 'Façon de jouer', [['both', 'Toucher ou glisser'], ['tap', 'Toucher'], ['drag', 'Glisser']])}
      ${pick('speed', 'Vitesse des pièces', [['none', 'Immédiate'], ['fast', 'Rapide'], ['normal', 'Normale'], ['slow', 'Lente']], P().anim ? P().speed : 'none')}
      ${tog('notice', 'Annonces écrites', '« Échec », « Roque », « Dame capturée »')}
      ${tog('why', 'Expliquer les coups impossibles', 'Jamais dans les parties de 5 minutes ou moins')}
      ${tog('askResign', 'Confirmer avant d\'abandonner')}${tog('expert', 'Analyse détaillée', 'Notation, évaluation chiffrée et précision')}`,
    place: () => `<h3>Panneau de partie</h3><div class="picks three">${[['left', 'À gauche'], ['right', 'À droite'], ['below', 'En dessous']].map(([v, l]) => `<button class="pick ${P().side === v ? 'on' : ''}" aria-pressed="${P().side === v}" data-act="setPref" data-k="side" data-v="${v}"><i class="lay lay-${v}"><b></b><b></b></i><span>${l}</span></button>`).join('')}</div>
      <p class="hint">Sur téléphone, le panneau est toujours sous le plateau.</p>
      ${pick('sidew', 'Largeur du panneau', [['s', 'Étroit'], ['m', 'Normal'], ['l', 'Large']])}
      ${slide('bsize', 'Taille du plateau', 70, 100)}
      ${pick('noticeAt', 'Place des annonces', [['top', 'Au-dessus du plateau'], ['center', 'Au centre']])}
      ${tog('times', 'Temps passé sur chaque coup', 'Affiché à côté de chaque coup, pour les deux joueurs')}`,
    fx: () => `${tog('intro', 'Face à face avant la partie')}${tog('endfx', 'Scène de fin', 'Victoire, défaite et nulle. Un toucher la passe')}
      ${tog('fx', 'Particules et secousses', 'Captures, promotions et confettis')}${tog('ring', 'Onde quand le roi est en échec')}${tog('trail', 'Traînée derrière les pièces')}
      ${tog('foeTalk', 'Réactions de l\'adversaire', 'Son visage change et il commente la partie')}${tog('emotes', 'Messages rapides avec un ami')}
      ${tog('pet', 'Mascotte', 'Elle regarde la partie et réagit')}<button class="btn sm" data-act="editPet">Modifier la mascotte</button>
      ${tog('lowfx', 'Alerte visuelle de temps', 'Bords rouges et pendule agrandie, utile sans le son')}${slide('lowAt', 'Prévenir à partir de', 5, 60, 5, ' s')}
      ${tog('page', 'Transitions entre les pages')}${tog('click', 'Onde au clic')}${tog('amb', 'Décor animé en arrière-plan')}
      ${tog('anim', 'Déplacement des pièces')}`,
    v3d: () => `${tog('v3d', 'Jouer en 3D', 'Glisse à côté du plateau pour tourner autour')}
      ${slide('light3d', 'Luminosité', 60, 180)}${slide('contrast3d', 'Contraste', 80, 140)}${slide('tilt', 'Hauteur de vue', 40, 86, 2, '°')}
      ${pick('skin3d', 'Pièces', [['world', 'De l\'univers'], ['bois', 'Bois clair et foncé'], ['net', 'Noir et blanc']])}
      ${tog('decor', 'Pendule et pièces prises sur la table', 'Toujours présentes en mode club')}${tog('hq', 'Belle qualité', 'À couper si l\'image saccade')}`,
    sound: () => `${tog('sound', 'Effets sonores', 'Bruit des pièces et fins de partie', store.d.sound)}${slide('volume', 'Volume des effets', 0, 100)}
      ${tog('voice', 'Voix', '« Échec ! », « En passant ! »')}${slide('vvol', 'Volume de la voix', 0, 100)}
      ${tog('low', 'Alerte de temps', 'Un bip à chaque seconde sous 10 secondes')}<button class="btn" data-act="tryVoice">Écouter</button>`,
    look: () => `<h3>Ambiance</h3><div class="moods">${Object.entries(MOODS).map(([k, [l, t]]) => `<button class="mood ${moodOf(P()) === k ? 'on' : ''}" aria-pressed="${moodOf(P()) === k}" data-act="mood" data-v="${k}"><b>${l}</b><small>${t}</small></button>`).join('')}</div>
      <h3>Univers</h3><p class="hint">L'univers change les couleurs, le plateau, les pièces et la vue 3D.</p><div class="world-row">${Object.entries(WORLDS).map(([k, w]) => `<button class="world-btn ${P().world === k ? 'on' : ''}" data-act="world" data-v="${k}" aria-pressed="${P().world === k}">${worldPreview(k)}<span><b>${w.label}</b></span></button>`).join('')}</div>
      <h3>Ta couleur</h3>
      <div class="swatches"><button class="swatch auto ${P().accent === 'auto' ? 'on' : ''}" data-act="setPref" data-k="accent" data-v="auto">De l'univers</button>${ACCENTS.map(([n, c]) => `<button class="swatch ${P().accent === c ? 'on' : ''}" data-act="setPref" data-k="accent" data-v="${c}" title="${n}" aria-label="${n}" style="--c:${c}"></button>`).join('')}
      <label class="swatch custom ${P().accent === 'auto' || ACCENTS.some(a => a[1] === P().accent) ? '' : 'on'}" title="Couleur libre"><input type="color" data-pref="accent" value="${P().accent === 'auto' ? cssVar('--acc') : P().accent}" aria-label="Couleur libre"></label></div>
      ${P().accent === 'auto' ? '' : pick('tint', 'Appliquer à', [['all', 'Tout, plateau compris'], ['ui', 'Menus et boutons'], ['btn', 'Boutons seulement']])}
      <button class="btn wide" data-act="resetPrefs">${ic('refresh-cw')} Remettre les réglages d'origine</button>`
  };

  const isOpen = () => !!bd && !$('#modal').classList.contains('hidden') && !!$('#modalBox .settings-modal');
  function preview() {
    bd.setCoords(P().coords);
    bd.setPosition(DEMO, { lastMove: P().showLast ? { from: 'd8', to: 'd7' } : null });
    bd.hideDests = !P().dests; bd.selected = 'f3'; bd.dests = new Set(['d4', 'e5', 'g5', 'h4', 'h2']); bd.applyHighlights();
    return bd.set3d(tab === 'v3d').then(() => bd.v3?.tune()).catch(() => {});
  }
  function draw() {
    const el = $('#modalBox'), at = isOpen() ? el.querySelector('.set-body').scrollTop : 0;
    if (!isOpen()) {
      modal(`<div class="settings-modal"><div class="set-head"><h2>Paramètres</h2><button class="icon-btn" data-act="closeModal" aria-label="Fermer">${ic('x')}</button></div>
        <div class="set-tabs" role="tablist"></div><div class="set-main"><div class="set-view" aria-hidden="true"><div class="frame"><div></div></div><p>Aperçu en direct</p></div><div class="set-body"></div></div></div>`);
      box = el.querySelector('.set-view .frame > div'); bd = new Board(box, {}); box.tabIndex = -1; bd.setInteractive(null);
    }
    el.querySelector('.set-tabs').innerHTML = TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-act="setTab" data-v="${k}">${l}</button>`).join('');
    el.querySelector('.set-tabs [aria-selected=true]').scrollIntoView({ block: 'nearest', inline: 'center' });
    const body = el.querySelector('.set-body'); body.innerHTML = VIEW[tab](); body.scrollTop = at;
    preview();
  }
  function set(k, v) {
    if (k === 'sound') store.d.sound = v;
    else if (k === 'speed') { P().anim = v !== 'none'; if (v !== 'none') P().speed = v; }
    else P()[k] = v;
    store.save(); onChange(k); if (isOpen()) preview();
  }
  $('#modalBox').addEventListener('input', e => {
    const i = e.target, k = i.dataset.pref; if (!k) return;
    if (i.type === 'checkbox') { set(k, i.checked); onCheck(k, i.checked); return; }
    if (i.type === 'range') i.previousElementSibling.querySelector('output').textContent = i.value + i.dataset.unit;
    set(k, i.type === 'range' ? +i.value : i.value);
  });
  return {
    open(t) { if (t) tab = t; draw(); }, isOpen, refresh: () => isOpen() && draw(),
    tab: v => { tab = v; draw(); $('#modalBox .set-body').scrollTop = 0; $(`#modalBox .set-tabs [data-v="${v}"]`).focus({ preventScroll: true }); },
    apply: v => { Object.assign(P(), MOODS[v][2]); if (MOODS[v][2].world) onWorld(MOODS[v][2].world); store.save(); onChange('mood'); },
    mood(v) { this.apply(v); draw(); },
    pick: (k, v) => { set(k, v); draw(); },
    theme: v => { store.d.theme = v; store.save(); onChange('theme'); draw(); },
    reset: () => { Object.assign(P(), DEFAULTS); store.d.theme = 'auto'; store.d.sound = true; store.save(); onChange('reset'); draw(); },
    closed: () => { bd?.set3d(false); bd = null; }
  };
}
