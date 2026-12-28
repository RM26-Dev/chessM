// Profil : titres, déblocages, carte de joueur et éditeur de personnage
import { PARTS, partList, BASE, cleanLook, drawChar, avatarHtml, FRAMES, BANNERS } from './avatar.js?v=12';
import { ic } from './ui.js?v=12';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = d => d.stats || {};
const cup = (d, k) => S(d).cups?.[k] || 0;
// id : [titre affiché, ce qu'il faut faire, avancement 0 à 1]
export const TITLES = {
  nouveau: ['Nouveau venu', 'Offert à tout le monde', () => 1],
  eleve: ['Bon élève', 'Terminer 6 leçons', d => Object.keys(d.school || {}).length / 6],
  victoire: ['Première victoire', 'Gagner une partie', d => S(d).wins / 1],
  rois: ['Chasseur de rois', 'Donner 5 échecs et mat', d => S(d).mates / 5],
  podium: ['Habitué du podium', 'Gagner 10 parties', d => S(d).wins / 10],
  terreur: ['Terreur du quartier', 'Gagner 50 parties', d => S(d).wins / 50],
  regulier: ['Métronome', 'Réussir le problème du jour 7 jours de suite', d => (d.daily?.best || 0) / 7],
  increvable: ['Increvable', 'Atteindre 10 en survie', d => (d.best?.survival || 0) / 10],
  camarade: ['Bon camarade', 'Finir une partie contre un ami', d => S(d).online / 1],
  devin: ['Devin', 'Réussir 20 coups d\'avance', d => S(d).pre / 20],
  coriace: ['Coriace', 'Battre un adversaire de niveau 1500', d => (S(d).beat || 0) / 1500],
  tombeur: ['Tombeur de maîtres', 'Battre un adversaire de niveau 2100', d => (S(d).beat || 0) / 2100],
  jardin: ['Champion du Jardin', 'Gagner la Coupe du Jardin', d => cup(d, 'jardin')],
  ville: ['Star de la Ville', 'Gagner la Coupe de la Ville', d => cup(d, 'ville')],
  souverain: ['Souverain', 'Gagner la Coupe Royale', d => cup(d, 'royale')],
  legende: ['Légende vivante', 'Gagner la Coupe des Légendes', d => cup(d, 'legendes')],
  collection: ['Collectionneur', 'Gagner 5 tournois', d => Object.values(S(d).cups || {}).reduce((a, b) => a + b, 0) / 5]
};
export const earned = (d, id) => !id || (TITLES[id]?.[2](d) || 0) >= 1;
// Objet verrouillé : titre qui l'ouvre
const LOCKS = {
  hat: { laurier: 'ville', couronne: 'souverain', aureole: 'legende', cornes: 'rois' },
  frame: { fleurs: 'jardin', laurier: 'ville', royal: 'souverain', eclairs: 'devin', flammes: 'podium', glace: 'increvable', neon: 'victoire' },
  banner: { aurore: 'regulier', lave: 'podium', or: 'souverain', legende: 'legende' },
  wear: { cape: 'souverain', armure: 'coriace', medaille: 'jardin' }
};
const WHAT = { hat: PARTS.hat, wear: PARTS.wear };
const itemName = (k, id) => (k === 'frame' ? FRAMES[id] : k === 'banner' ? BANNERS[id] : WHAT[k][id][0]);
const KIND = { hat: 'chapeau', frame: 'décoration', banner: 'bannière', wear: 'tenue' };
export const prizes = title => Object.entries(LOCKS).flatMap(([k, m]) => Object.entries(m).filter(([, t]) => t === title).map(([id]) => `${KIND[k]} « ${itemName(k, id)} »`));

export function initProfile(d) {
  d.stats ||= { wins: d.w || 0, mates: 0, online: 0, pre: 0, beat: 0, cups: {} }; d.stats.cups ||= {};
  const c = d.card ||= { look: { ...BASE, hat: 'casquette', hatC: '#3d8bff', wear: 'capuche', wearC: '#ff5d73' } };
  c.look = cleanLook(c.look); if (!Object.hasOwn(FRAMES, c.frame)) c.frame = 'sans'; if (!Object.hasOwn(BANNERS, c.banner)) c.banner = 'univers'; if (!Object.hasOwn(TITLES, c.title)) c.title = 'nouveau';
  const p = d.pet ||= { name: 'Pionnette', look: { ...BASE, hat: 'couronne', wear: 'echarpe', wearC: '#ff5d73', bg: '#ff8a5c' } };
  p.look = cleanLook(p.look); p.name = String(p.name || 'Pionnette').slice(0, 14);
  d.titles ||= Object.keys(TITLES).filter(id => earned(d, id));
}
// Carte reçue d'un autre joueur : seules les valeurs connues passent
export const cleanCard = c => ({ look: cleanLook(c?.look), frame: typeof c?.frame === 'string' && Object.hasOwn(FRAMES, c.frame) ? c.frame : 'sans', banner: typeof c?.banner === 'string' && Object.hasOwn(BANNERS, c.banner) ? c.banner : 'univers', title: typeof c?.title === 'string' && Object.hasOwn(TITLES, c.title) ? c.title : 'nouveau' });
export function newTitles(d) {
  const got = Object.keys(TITLES).filter(id => !d.titles.includes(id) && earned(d, id)); d.titles.push(...got); return got;
}
export const cardHtml = (c, name, extra = '', o = {}) => `<div class="card-top bn bn-${c.banner}"></div><div class="card-id">${avatarHtml(c.look, c.frame, { cls: 'xl', ...o })}<div class="card-txt"><b class="card-name">${esc(name)}</b><span class="tit">${TITLES[c.title][0]}</span>${extra}</div></div>`;

const TABS = [['kind', 'Tête'], ['face', 'Visage'], ['hat', 'Chapeau'], ['specs', 'Lunettes'], ['wear', 'Tenue'], ['frame', 'Décoration'], ['banner', 'Bannière'], ['title', 'Titre']];
const SKINS = ['#ffe9d2', '#ffd9bd', '#f2c6a0', '#d99a6c', '#a86a44', '#7a4a30', '#fff0d6', '#ff9f9f', '#ffd27a', '#a8e08a', '#9fdcff', '#c9a7ff'];
const COLS = ['#ff5d73', '#ff9d2e', '#ffd23a', '#4fae6a', '#25b89a', '#3d8bff', '#7a5cff', '#d64fc4', '#6b3f2a', '#22161a', '#8c93a8', '#ffffff'];

export function createProfile({ $, store, modal, onChange, name }) {
  let tab = 'kind', who = 'me';
  const cfg = () => (who === 'pet' ? store.d.pet : store.d.card), L = () => cfg().look;
  const lock = (k, id) => (who === 'me' && LOCKS[k]?.[id] && !earned(store.d, LOCKS[k][id]) ? TITLES[LOCKS[k][id]] : null);
  const tile = (k, id, label, art, on) => { const lk = lock(k, id); return `<button class="pick ${on ? 'on' : ''} ${lk ? 'locked' : ''}" data-act="wear" data-k="${k}" data-v="${id}" aria-pressed="${on}" ${lk ? `title="${esc(lk[1])}"` : ''}>${art}<span>${label}</span>${lk ? `<small>${esc(lk[1])}</small>` : ''}</button>`; };
  const parts = k => `<div class="picks">${partList(k).map(([id, l]) => tile(k, id, l, drawChar({ ...L(), [k]: id, ...(k === 'hair' ? { hat: 'sans' } : {}) }), L()[k] === id)).join('')}</div>`;
  const colors = (k, label, list = COLS) => `<h3>${label}</h3><div class="swatches">${list.map(c => `<button class="swatch ${L()[k] === c ? 'on' : ''}" data-act="wear" data-k="${k}" data-v="${c}" aria-label="${c}" style="--c:${c}"></button>`).join('')}<label class="swatch custom ${list.includes(L()[k]) ? '' : 'on'}" title="Couleur libre"><input type="color" data-look="${k}" value="${L()[k]}" aria-label="Couleur libre"></label></div>`;
  const VIEW = {
    kind: () => colors('skin', 'Couleur', SKINS) + '<h3>Forme</h3>' + parts('kind') + '<h3>Cheveux</h3>' + parts('hair') + colors('hairC', 'Couleur des cheveux'),
    face: () => '<h3>Yeux</h3>' + parts('eyes') + '<h3>Bouche</h3>' + parts('mouth'),
    hat: () => colors('hatC', 'Couleur') + '<h3>Modèle</h3>' + parts('hat'), specs: () => colors('specsC', 'Couleur') + '<h3>Modèle</h3>' + parts('specs'),
    wear: () => colors('wearC', 'Couleur') + '<h3>Modèle</h3>' + parts('wear') + colors('bg', 'Fond de l\'avatar'),
    frame: () => `<div class="picks">${Object.entries(FRAMES).map(([id, l]) => tile('frame', id, l, avatarHtml(L(), id), cfg().frame === id)).join('')}</div>`,
    banner: () => `<div class="picks two-up">${Object.entries(BANNERS).map(([id, l]) => tile('banner', id, l, `<i class="bn bn-${id}"></i>`, cfg().banner === id)).join('')}</div>`,
    title: () => `<div class="title-list">${Object.entries(TITLES).map(([id, [l, how, f]]) => { const v = Math.max(0, Math.min(1, f(store.d) || 0)), ok = v >= 1, pz = prizes(id); return `<button class="title-row ${cfg().title === id ? 'on' : ''} ${ok ? '' : 'locked'}" data-act="wear" data-k="title" data-v="${id}" aria-pressed="${cfg().title === id}"><span><b>${l}</b><small>${how}${pz.length ? `. Ouvre : ${pz.join(', ')}` : ''}</small></span>${ok ? ic('check') : `<i class="bar" style="--v:${v}"></i>`}</button>`; }).join('')}</div>`
  };
  const open = () => !$('#modal').classList.contains('hidden') && $('#modalBox .editor');
  function draw() {
    const pet = who === 'pet', box = $('#modalBox'), at = open() ? box.querySelector('.set-body').scrollTop : 0, tabs = pet ? TABS.slice(0, 5) : TABS;
    if (!tabs.some(t => t[0] === tab)) tab = 'kind';
    if (!open()) modal(`<div class="settings-modal editor"><div class="set-head"><h2></h2><button class="icon-btn" data-act="closeModal" aria-label="Fermer">${ic('x')}</button></div><div class="set-tabs" role="tablist"></div><div class="set-main"><div class="set-view"><div class="pcard" id="edCard"></div><button class="btn" data-act="shuffle">${ic('refresh-cw')} Au hasard</button>${pet ? `<button class="btn" data-act="petToggle" aria-pressed="${store.d.prefs.pet}"></button>` : ''}</div><div class="set-body"></div></div></div>`);
    box.querySelector('.set-head h2').textContent = pet ? 'Ta mascotte' : 'Ton personnage';
    box.querySelector('.set-tabs').innerHTML = tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-act="edTab" data-v="${k}">${l}</button>`).join('');
    box.querySelector('.set-tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const pt = box.querySelector('[data-act=petToggle]'); if (pt) pt.textContent = store.d.prefs.pet ? 'Retirer la mascotte' : 'Remettre la mascotte';
    card(); const b = box.querySelector('.set-body'); b.innerHTML = VIEW[tab](); b.scrollTop = at;
  }
  function card() {
    const c = cfg(), pet = who === 'pet', el = $('#edCard'); if (!el) return;
    el.innerHTML = pet ? `<div class="card-top bn bn-univers"></div><div class="card-id">${avatarHtml(c.look, 'sans', { cls: 'xl' })}<div class="card-txt"><input id="petName" maxlength="14" value="${esc(c.name)}" aria-label="Nom de la mascotte"><span class="tit">Mascotte</span></div></div>` : cardHtml(c, name());
  }
  function set(k, v) {
    const c = cfg();
    if (lock(k, v) || (k === 'title' && !earned(store.d, v))) return false;
    if (k in BASE) c.look = cleanLook({ ...c.look, [k]: v }); else c[k] = v;
    store.save(); onChange(); return true;
  }
  $('#modalBox').addEventListener('input', e => { if (e.target.dataset.look) { set(e.target.dataset.look, e.target.value); card(); } });
  $('#modalBox').addEventListener('change', e => { if (e.target.dataset.look) draw(); if (e.target.id === 'petName') { store.d.pet.name = e.target.value.trim().slice(0, 14) || 'Pionnette'; e.target.value = store.d.pet.name; store.save(); onChange(); } });
  return {
    open(w = 'me', t = 'kind') { who = w; tab = t; draw(); },
    tab(v) { tab = v; draw(); $('#modalBox .set-body').scrollTop = 0; },
    wear(k, v) { const ok = set(k, v); if (ok) draw(); return ok; },
    shuffle() { const r = l => l[Math.floor(Math.random() * l.length)], o = { ...L() }; for (const k in PARTS) o[k] = r(partList(k).map(x => x[0]).filter(id => !lock(k, id))); if (o.kind !== 'humain') o.hair = 'sans'; Object.assign(o, { skin: r(SKINS), hairC: r(COLS), hatC: r(COLS), specsC: r(COLS), wearC: r(COLS), bg: r(['#ffb84d', '#ff9fb5', '#9fdcff', '#a8e0c0', '#cdb8ff', '#ffe08a']) }); cfg().look = cleanLook(o); store.save(); onChange(); draw(); }
  };
}
