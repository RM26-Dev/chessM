// Paramètres : rubriques et échiquier d'aperçu mis à jour en direct
import { Board } from './board.js?v=11';
import { WORLDS, worldPreview } from './worlds.js?v=11';
import { ic } from './ui.js?v=11';

export const DEFAULTS = {
  accent: 'auto', anim: true, speed: 'normal', fx: true, pieces: 'tournoi', psize: 94, deco: false, coords: 'in', bsize: 100, sqb: 100, sqc: 100, lite: '#eeeed2', dark: '#6f8f5c',
  showLast: true, dests: true, input: 'both', premove: true, retake: false, queen: false, askResign: true, why: true, notice: true,
  voice: true, vvol: 90, volume: 100, low: true, expert: false,
  light3d: 100, contrast3d: 100, tilt: 58, skin3d: 'bois', decor: false, hq: true
};
const THEMES = [['auto', 'De l\'univers'], ['bois', 'Noyer', '#f0d9b5', '#a97b58'], ['vert', 'Jade', '#eeeed2', '#6f8f5c'], ['bleu', 'Ardoise', '#dee3e6', '#788fa0'], ['bronze', 'Bronze', '#e9dcc3', '#a88a62'], ['nuit', 'Nuit', '#cfcbc1', '#707b8c'], ['marbre', 'Marbre', '#ebe8e1', '#a19c92'], ['rubis', 'Rubis', '#f1e2de', '#b0646b'], ['perso', 'Mes couleurs']];
const ACCENTS = [['Laiton', '#b8975a'], ['Or', '#d4af37'], ['Rubis', '#e0245e'], ['Grenat', '#b4233c'], ['Émeraude', '#2fbf71'], ['Saphir', '#3b82f6'], ['Améthyste', '#9b6bdf'], ['Cuivre', '#c8784a']];
const TABS = [['board', 'Plateau'], ['play', 'Partie'], ['v3d', 'Vue 3D'], ['sound', 'Son'], ['look', 'Apparence']];
const DEMO = 'r2q1rk1/bpp2ppp/p1npbn2/4p3/4P3/1BPP1N1P/PP1N1PP1/R1BQR1K1 w - - 0 11';

export function createSettings({ $, store, modal, onChange, onCheck, cssVar }) {
  let tab = 'board', box = null, bd = null;
  const P = () => store.d.prefs;

  const tog = (k, label, desc, val = P()[k]) => `<label class="tog"><input type="checkbox" data-pref="${k}" ${val ? 'checked' : ''}><span class="knob"></span><span class="tl"><b>${label}</b>${desc ? `<small>${desc}</small>` : ''}</span></label>`;
  const pick = (k, label, list, val = P()[k]) => `<div class="field"><h3>${label}</h3><div class="chips">${list.map(([v, l]) => `<button class="chip-btn ${val === v ? 'on' : ''}" aria-pressed="${val === v}" data-act="setPref" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const slide = (k, label, min, max, step = 5, unit = ' %') => `<label class="range"><span><b>${label}</b><output>${P()[k]}${unit}</output></span><input type="range" data-pref="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${P()[k]}"></label>`;

  const VIEW = {
    board: () => `<h3>Couleurs des cases</h3>
      <div class="sq-row">${THEMES.map(([k, l, a, b]) => { const [x, y] = k === 'auto' ? WORLDS[P().world].squares : k === 'perso' ? [P().lite, P().dark] : [a, b]; return `<button class="sq-btn ${store.d.theme === k ? 'on' : ''}" aria-pressed="${store.d.theme === k}" data-act="theme" data-v="${k}"><i style="--a:${x};--b:${y}"></i>${l}</button>`; }).join('')}</div>
      ${store.d.theme === 'perso' ? `<div class="two"><label class="color">Cases claires<input type="color" data-pref="lite" value="${P().lite}"></label><label class="color">Cases foncées<input type="color" data-pref="dark" value="${P().dark}"></label></div>` : ''}
      ${slide('sqb', 'Luminosité des cases', 70, 130)}${slide('sqc', 'Contraste des cases', 70, 150)}
      ${pick('pieces', 'Pièces', [['tournoi', 'Tournoi'], ['world', 'De l\'univers'], ['classic', 'Noir et blanc']])}
      ${slide('psize', 'Taille des pièces', 80, 100, 2)}${slide('bsize', 'Taille du plateau', 70, 115)}
      ${pick('coords', 'Lettres et chiffres', [['in', 'Dans les cases'], ['out', 'Autour'], ['off', 'Masqués']])}
      ${tog('showLast', 'Surligner le dernier coup')}${tog('dests', 'Montrer les cases possibles')}${tog('deco', 'Motifs sur les cases', 'Le décor de l\'univers, moins lisible en partie rapide')}`,
    play: () => `${tog('premove', 'Coup d\'avance', 'Prépare ton coup pendant que l\'adversaire réfléchit. Il part tout seul, ou s\'annule s\'il n\'est plus possible')}
      ${tog('retake', 'Coup d\'avance sur ses propres pièces', 'Pour reprendre aussitôt si ta pièce est capturée')}
      ${tog('queen', 'Promotion directe en dame', 'Sans demander quelle pièce choisir')}
      ${pick('input', 'Façon de jouer', [['both', 'Toucher ou glisser'], ['tap', 'Toucher'], ['drag', 'Glisser']])}
      ${pick('speed', 'Vitesse des pièces', [['none', 'Immédiate'], ['fast', 'Rapide'], ['normal', 'Normale'], ['slow', 'Lente']], P().anim ? P().speed : 'none')}
      ${tog('notice', 'Annonces écrites', '« Échec », « Roque » au-dessus du plateau')}
      ${tog('why', 'Expliquer les coups impossibles', 'Jamais dans les parties de 5 minutes ou moins')}
      ${tog('askResign', 'Confirmer avant d\'abandonner')}${tog('expert', 'Analyse détaillée', 'Notation, évaluation chiffrée et précision')}`,
    v3d: () => `${tog('v3d', 'Jouer en 3D', 'Glisse à côté du plateau pour tourner autour')}
      ${slide('light3d', 'Luminosité', 60, 180)}${slide('contrast3d', 'Contraste', 80, 140)}${slide('tilt', 'Hauteur de vue', 40, 86, 2, '°')}
      ${pick('skin3d', 'Pièces', [['bois', 'Bois clair et foncé'], ['net', 'Noir et blanc'], ['world', 'De l\'univers']])}
      ${tog('decor', 'Pendule et pièces prises sur la table', 'Toujours présentes en mode club')}${tog('hq', 'Belle qualité', 'À couper si l\'image saccade')}`,
    sound: () => `${tog('sound', 'Effets sonores', 'Bruit des pièces et fins de partie', store.d.sound)}${slide('volume', 'Volume des effets', 0, 100)}
      ${tog('voice', 'Voix', '« Échec ! », « En passant ! »')}${slide('vvol', 'Volume de la voix', 0, 100)}
      ${tog('low', 'Alerte de temps', 'Un bip à chaque seconde sous 10 secondes')}<button class="btn" data-act="tryVoice">Écouter</button>`,
    look: () => `<h3>Univers</h3><div class="world-row">${Object.entries(WORLDS).map(([k, w]) => `<button class="world-btn ${P().world === k ? 'on' : ''}" data-act="world" data-v="${k}" aria-pressed="${P().world === k}">${worldPreview(k)}<span><b>${w.label}</b></span></button>`).join('')}</div>
      <h3>Couleur des boutons</h3>
      <div class="swatches"><button class="swatch auto ${P().accent === 'auto' ? 'on' : ''}" data-act="setPref" data-k="accent" data-v="auto">De l'univers</button>${ACCENTS.map(([n, c]) => `<button class="swatch ${P().accent === c ? 'on' : ''}" data-act="setPref" data-k="accent" data-v="${c}" title="${n}" aria-label="${n}" style="--c:${c}"></button>`).join('')}
      <label class="swatch custom ${P().accent === 'auto' || ACCENTS.some(a => a[1] === P().accent) ? '' : 'on'}" title="Couleur libre"><input type="color" data-pref="accent" value="${P().accent === 'auto' ? cssVar('--acc') : P().accent}" aria-label="Couleur libre"></label></div>
      ${tog('fx', 'Confettis et secousses')}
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
    pick: (k, v) => { set(k, v); draw(); },
    theme: v => { store.d.theme = v; store.save(); onChange('theme'); draw(); },
    reset: () => { Object.assign(P(), DEFAULTS); store.d.theme = 'auto'; store.d.sound = true; store.save(); onChange('reset'); draw(); },
    closed: () => { bd?.set3d(false); bd = null; }
  };
}
