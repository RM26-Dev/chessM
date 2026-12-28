// Personnages dessinés : avatar du joueur, adversaires et mascotte
let uid = 0;
const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const C = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const LINE = '#2a1438', ST = `stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const mix = (h, k) => { const n = parseInt(h.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.abs(k); return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join(''); };

// Tête centrée en (60,58). back : derrière la tête, s : contour, top : hauteur où se pose le chapeau
const KINDS = {
  pion: { label: 'Pion', s: 'M60 30a28 28 0 1 1 0 56 28 28 0 0 1 0-56z', top: 33 },
  humain: { label: 'Humain', s: 'M60 30c17 0 26 11 26 27 0 18-12 31-26 31S34 75 34 57c0-16 9-27 26-27z', back: c => C(34, 60, 6.5, c, ST) + C(86, 60, 6.5, c, ST), top: 34 },
  tour: { label: 'Tour', s: 'M34 31h11v7h9v-7h12v7h9v-7h11c2 0 3 1 3 3v46c0 5-4 8-9 8H40c-5 0-9-3-9-8V34c0-2 1-3 3-3z', top: 36 },
  fou: { label: 'Fou', s: 'M60 20c15 12 27 24 27 41 0 17-12 27-27 27S33 78 33 61c0-17 12-29 27-41z', over: c => P('M66 29l5 4-9 11-5-4z', mix(c, -.35)), top: 32 },
  cavalier: { label: 'Cavalier', s: 'M60 30c13 0 21 8 21 20 0 7-2 11-2 17 0 14-8 22-19 22s-19-8-19-22c0-6-2-10-2-17 0-12 8-20 21-20z', back: c => P('M41 40l-7-20 17 10zM79 40l7-20-17 10z', c, ST), over: c => P('M60 30c-8 0-10 8-6 17 3-4 9-4 12 0 4-9 2-17-6-17z', mix(c, -.45)) + P('M43 68c4 6 30 6 34 0 1 12-6 20-17 20s-18-8-17-20z', mix(c, .45)) + C(53, 80, 1.8, LINE) + C(67, 80, 1.8, LINE), my: -1, top: 32 },
  chat: { label: 'Chat', s: 'M60 33c18 0 29 10 29 27S76 88 60 88 31 77 31 60s11-27 29-27z', back: c => P('M34 50l-3-28 22 13zM86 50l3-28-22 13z', c, ST) + P('M37 42l-2-13 11 7zM83 42l2-13-11 7z', '#ff9fb0'), over: () => P('M57 65h6l-3 3.500z', '#ff7f96') + `<g ${ST} stroke-width="1.8" fill="none"><path d="M36 66l-11-2M36 71l-10 3M84 66l11-2M84 71l10 3"/></g>`, top: 35 },
  ours: { label: 'Ours', s: 'M60 31c19 0 30 12 30 29S77 88 60 88 30 77 30 60s11-29 30-29z', back: c => C(37, 36, 10, c, ST) + C(83, 36, 10, c, ST) + C(37, 36, 5, mix(c, .4)) + C(83, 36, 5, mix(c, .4)), over: c => `<ellipse cx="60" cy="73" rx="14" ry="11" fill="${mix(c, .5)}"/><ellipse cx="60" cy="67" rx="4.500" ry="3" fill="${LINE}"/>`, my: 3, top: 33 },
  robot: { label: 'Robot', s: 'M38 33h44c6 0 9 3 9 9v36c0 6-3 9-9 9H38c-6 0-9-3-9-9V42c0-6 3-9 9-9z', back: c => P('M60 33V18', 'none', ST) + C(60, 17, 5, '#ff5d73', ST) + P('M29 52h-7v16h7M91 52h7v16h-7', mix(c, -.2), ST), over: c => P('M37 44c0-3 2-5 5-5h36c3 0 5 2 5 5v34c0 2-2 4-5 4H42c-3 0-5-2-5-4z', mix(c, .55)), top: 35 },
  fantome: { label: 'Fantôme', s: 'M60 26c18 0 29 13 29 31v36c-5 0-6-6-10-6s-5 6-9 6-6-6-10-6-6 6-10 6-5-6-9-6-5 6-10 6V57c0-18 11-31 29-31z', top: 31 },
  dragon: { label: 'Dragon', s: 'M60 32c18 0 28 10 28 26 0 17-12 30-28 30S32 75 32 58c0-16 10-26 28-26z', back: c => P('M40 40c-9-3-13-11-12-20 8 2 14 7 18 15zM80 40c9-3 13-11 12-20-8 2-14 7-18 15z', '#ffd98a', ST) + P('M31 62l-12-6 2 14zM89 62l12-6-2 14z', mix(c, -.25), ST), over: c => P('M60 30l5 8-5 7-5-7z', mix(c, -.35)) + `<ellipse cx="60" cy="74" rx="16" ry="9" fill="${mix(c, .35)}"/>` + C(54, 70, 1.7, LINE) + C(66, 70, 1.7, LINE), my: 3, top: 34 }
};
const EYES = {
  rond: ['Ronds', (x, m) => C(x, 58, 4.6, LINE) + C(x + 1.5, 56.2, 1.6, '#fff')],
  grand: ['Grands', (x, m) => `<ellipse cx="${x}" cy="57" rx="7" ry="8" fill="#fff" ${ST} stroke-width="2"/>` + C(x + (x < 60 ? 1.5 : -1.5), 58, 4, LINE) + C(x + 1.5, 56, 1.400, '#fff')],
  zen: ['Zen', x => P(`M${x - 6} 57q6 6 12 0`, 'none', ST)],
  joie: ['Rieurs', x => P(`M${x - 6} 60q6-8 12 0`, 'none', ST)],
  malin: ['Malins', x => C(x, 59, 4.4, LINE) + C(x + 1.4, 57.6, 1.400, '#fff') + P(x < 60 ? `M${x - 7} 50l12 4` : `M${x + 7} 50l-12 4`, 'none', ST)],
  etoile: ['Étoiles', x => P(`M${x} 49l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300-5.600-3-5.600 3 1.200-6.300-4.600-4.400 6.300-.8z`, '#ffc21a', `${ST} stroke-width="1.500"`)],
  coeur: ['Cœurs', x => P(`M${x} 65c-9-6-8-13-4-13 2 0 4 2 4 3 0-1 2-3 4-3 4 0 5 7-4 13z`, '#ff3d64')],
  dodo: ['Endormis', x => P(`M${x - 6} 59h12`, 'none', ST)],
  choc: ['Surpris', x => C(x, 57, 8, '#fff', `${ST} stroke-width="2"`) + C(x, 57, 2.6, LINE)],
  triste: ['Tristes', x => C(x, 60, 4.400, LINE) + C(x + 1.4, 58.4, 1.400, '#fff') + P(x < 60 ? `M${x - 6} 53l10-4` : `M${x + 6} 53l-10-4`, 'none', ST)]
};
const MOUTHS = {
  sourire: ['Sourire', 'M52 72q8 8 16 0', 'none'], rire: ['Rire', 'M50 70h20c0 8-4 12-10 12s-10-4-10-12z', '#a3203f'], neutre: ['Neutre', 'M54 74h12', 'none'], moue: ['Moue', 'M53 77q7-7 14 0', 'none'],
  coin: ['En coin', 'M53 74q8 4 14-3', 'none'], langue: ['Langue', 'M51 71q9 7 18 0', 'none'], oh: ['Oh', 'M60 71a5 6 0 1 1 0 12 5 6 0 0 1 0-12z', '#a3203f'], dents: ['Dents', 'M50 71h20c0 7-4 9-10 9s-10-2-10-9z', '#fff'], crispe: ['Crispé', 'M51 75l4-3 4 3 4-3 4 3 3-2', 'none']
};
const HAIR = {
  sans: ['Aucun', () => ''], court: ['Court', c => P('M33 56c-3-19 9-31 27-31s30 12 27 31c-4-6-5-11-7-14-8 3-25 3-37-1-5 4-7 9-10 15z', c, ST)], boucle: ['Bouclé', c => `<g ${ST} fill="${c}">${[[36, 42], [44, 32], [56, 27], [69, 28], [79, 35], [85, 45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.500"/>`).join('')}</g>${P('M38 42c10-9 34-9 44 0l-3 5c-12-7-26-7-38 0z', c)}`],
  long: ['Long', c => P('M34 50c2-15 12-22 26-22s24 7 26 22c-9-3-15-7-19-13-6 7-18 12-33 13z', c, ST), c => P('M60 23c23 0 33 16 32 38-1 17 2 26 5 33H23c3-7 6-16 5-33-1-22 9-38 32-38z', c, ST)], pique: ['En pique', c => P('M33 52l-6-14 11 2-3-15 13 8 6-15 10 13 12-10 1 14 13-2-6 13 5 8-9-2c-10-8-28-9-39-1z', c, ST)],
  chignon: ['Chignon', c => P('M34 52c1-16 11-24 26-24s25 8 26 24c-13-2-20-7-26-14-6 7-13 12-26 14z', c, ST), c => C(60, 20, 11, c, ST)], meche: ['Mèche', c => P('M34 54c-3-18 8-29 25-29 17 0 30 9 28 29-4-4-7-8-8-12-10 5-26 5-36-3-3 4-7 9-9 15z', c, ST) + P('M44 30c9 14 24 14 34 11-3 7-22 10-33 0z', mix(c, -.2))]
};
// Chapeaux dessinés posés à y = 34
const HATS = {
  sans: ['Aucun', () => ''],
  bonnet: ['Bonnet', c => P('M33 36c0-17 10-27 27-27s27 10 27 27z', c, ST) + P('M30 32h60c2 0 3 1 3 3v5c0 2-1 3-3 3H30c-2 0-3-1-3-3v-5c0-2 1-3 3-3z', mix(c, .35), ST) + C(60, 8, 6.5, mix(c, .55), ST)],
  casquette: ['Casquette', c => P('M33 38c0-18 11-26 27-26s27 8 27 26z', c, ST) + P('M58 37c14-4 34-3 46 4-12 4-32 4-46 1z', mix(c, -.25), ST) + C(60, 12, 2.5, mix(c, -.25))],
  fete: ['Chapeau de fête', c => P('M60-2l17 36c-10 5-24 5-34 0z', c, ST) + P('M53 13l14 6M48 24l24 8', 'none', `stroke="#fff" stroke-width="4"`) + C(60, -1, 5, '#ffd23a', ST)],
  audio: ['Casque audio', c => P('M31 58V50c0-19 12-30 29-30s29 11 29 30v8', 'none', `stroke="${LINE}" stroke-width="9" stroke-linecap="round"`) + P('M31 58V50c0-19 12-30 29-30s29 11 29 30v8', 'none', `stroke="${c}" stroke-width="4.500" stroke-linecap="round"`) + `<g fill="${c}" ${ST}><rect x="23" y="50" width="13" height="22" rx="6"/><rect x="84" y="50" width="13" height="22" rx="6"/></g>`],
  haut: ['Haut-de-forme', c => P('M42 32V7c0-2 1-3 3-3h30c2 0 3 1 3 3v25z', c, ST) + P('M42 23h36v8H42z', '#ff5d73') + P('M30 31h60c2 0 3 1 3 3s-1 4-3 4H30c-2 0-3-2-3-4s1-3 3-3z', c, ST)],
  toque: ['Toque', () => P('M42 37V24c-12-1-13-17-1-18 3-8 13-10 19-4 6-6 16-4 19 4 12 1 11 17-1 18v13z', '#fff', ST)],
  mage: ['Magicien', c => P('M67-6c-2 9 2 14 13 38H40C48 14 55 1 67-6z', c, ST) + P('M26 33c16-6 52-6 68 0 1 5-68 5-68 0z', mix(c, -.2), ST) + P('M58 13l1.500 3.500 3.500.5-2.500 2.500.6 3.500-3.100-1.800-3.100 1.800.6-3.500-2.500-2.500 3.500-.5z', '#ffd23a')],
  pirate: ['Pirate', c => P('M26 36c4-18 18-29 34-29s30 11 34 29c-20-8-48-8-68 0z', c, ST) + C(60, 20, 5, '#fff') + P('M51 27l18-6M69 27l-18-6', 'none', 'stroke="#fff" stroke-width="2.500"')],
  fleurs: ['Fleurs', c => [[36, 36], [48, 28], [60, 25], [72, 28], [84, 36]].map(([x, y], i) => `<g>${[0, 72, 144, 216, 288].map(a => `<circle cx="${x + 5 * Math.cos(a * .01745)}" cy="${y + 5 * Math.sin(a * .01745)}" r="4" fill="${i % 2 ? '#fff' : c}" stroke="${LINE}" stroke-width="1.300"/>`).join('')}<circle cx="${x}" cy="${y}" r="3" fill="#ffd23a"/></g>`).join('')],
  cornes: ['Viking', c => P('M37 32C24 30 20 18 23 8c4 8 10 11 18 12zM83 32c13-2 17-14 14-24-4 8-10 11-18 12z', '#fff3dc', ST) + P('M34 38c0-17 10-25 26-25s26 8 26 25z', c, ST) + P('M56 13h8v25h-8z', mix(c, -.25))],
  laurier: ['Lauriers', () => [-1, 1].map(s => [[27, 50, 95], [25, 39, 70], [30, 28, 45], [39, 20, 20]].map(([x, y, a]) => { const X = s < 0 ? x : 120 - x; return `<ellipse cx="${X}" cy="${y}" rx="9" ry="4.300" fill="#5cc46a" stroke="${LINE}" stroke-width="2" transform="rotate(${s < 0 ? -a : a} ${X} ${y})"/>`; }).join('')).join('')],
  couronne: ['Couronne', () => P('M35 36l-5-25 16 12L60 4l14 19 16-12-5 25z', '#ffc21a', ST) + P('M35 30c16 4 34 4 50 0v7c-16 4-34 4-50 0z', '#ff9d1a', ST) + C(30, 10, 4, '#ff4d6d', ST) + C(60, 4, 4.500, '#25c9b0', ST) + C(90, 10, 4, '#7a5cff', ST) + C(60, 35, 2.6, '#ff4d6d')],
  aureole: ['Auréole', () => `<ellipse cx="60" cy="13" rx="22" ry="6" fill="none" stroke="${LINE}" stroke-width="8"/><ellipse cx="60" cy="13" rx="22" ry="6" fill="none" stroke="#ffd95a" stroke-width="4.500"/>`]
};
const SPECS = {
  sans: ['Rien', () => ''], rondes: ['Lunettes rondes', c => `<g fill="#fff" fill-opacity=".28" stroke="${c}" stroke-width="3.500"><circle cx="48" cy="58" r="10"/><circle cx="72" cy="58" r="10"/></g>${P('M58 57q2-2 4 0', 'none', `stroke="${c}" stroke-width="3.500"`)}`],
  soleil: ['Lunettes de soleil', c => P('M34 50h52v5c0 8-4 13-11 13s-11-5-13-11h-4c-2 6-6 11-13 11s-11-5-11-13z', c, ST) + P('M40 54l6 0-4 7zM67 54h6l-4 7z', '#fff', 'opacity=".45"')],
  etoile: ['Lunettes étoile', c => [48, 72].map(x => P(`M${x} 45l3.800 8.200 9 1.100-6.600 6.200 1.700 8.900-7.900-4.400-7.900 4.400 1.700-8.900-6.600-6.200 9-1.100z`, c, `${ST} stroke-width="2.500" fill-opacity=".85"`)).join('')],
  monocle: ['Monocle', c => `<circle cx="72" cy="58" r="10.500" fill="#fff" fill-opacity=".25" stroke="${c}" stroke-width="3.500"/>${P('M81 64q5 12 0 24', 'none', `stroke="${c}" stroke-width="2"`)}`],
  loup: ['Masque', c => P('M31 52c8-7 20-6 29-1 9-5 21-6 29 1 0 12-7 19-15 19-6 0-10-3-14-8-4 5-8 8-14 8-8 0-15-7-15-19zM48 53c-5 0-7 3-7 6s4 5 7 5 7-2 7-5-2-6-7-6zm24 0c-5 0-7 3-7 6s4 5 7 5 7-2 7-5-2-6-7-6z', c, `${ST} fill-rule="evenodd" stroke-width="2.500"`)],
  visiere: ['Visière néon', c => P('M30 50c20-4 40-4 60 0l-2 13c-18 5-38 5-56 0z', c, `${ST} fill-opacity=".85"`) + P('M35 54c16-3 34-3 50 0', 'none', 'stroke="#fff" stroke-width="2.500" stroke-linecap="round"')]
};
const BODY = 'M18 124c0-20 16-31 42-31s42 11 42 31z';
const WEAR = {
  uni: ['Pull', c => P(BODY, c, ST) + P('M46 95c4 7 24 7 28 0', 'none', ST)], raye: ['Marinière', c => P(BODY, '#fff', ST) + P('M26 104h68M20 113h80', 'none', `stroke="${c}" stroke-width="5"`)],
  noeud: ['Nœud papillon', c => P(BODY, '#fff', ST) + P('M60 100l-15-8v16zM60 100l15-8v16z', c, ST) + C(60, 100, 4, mix(c, -.3), ST)], echarpe: ['Écharpe', c => P(BODY, mix(c, -.35), ST) + P('M38 90c12 8 32 8 44 0l3 9c-14 10-36 10-50 0z', c, ST) + P('M70 101l12-3 4 24H74z', c, ST)],
  costume: ['Costume', c => P(BODY, c, ST) + P('M48 94l12 28 12-28c-7 3-17 3-24 0z', '#fff', ST) + P('M57 99h6l3 20h-12z', '#ff4d6d', `${ST} stroke-width="2"`)], capuche: ['Sweat', c => P('M30 100c0-14 60-14 60 0-8 8-52 8-60 0z', mix(c, -.25), ST) + P(BODY, c, ST) + P('M52 98v13M68 98v13', 'none', 'stroke="#fff" stroke-width="2.500" stroke-linecap="round"')],
  cape: ['Cape royale', c => P(BODY, c, ST) + `<g fill="#fff" ${ST} stroke-width="2.500"><path d="M34 98c14-8 38-8 52 0l-4 12c-12-6-32-6-44 0z"/></g>` + [[44, 102], [60, 100], [76, 102]].map(([x, y]) => C(x, y, 1.8, LINE)).join(''), c => P('M14 124c-2-26 10-46 46-46s48 20 46 46z', mix(c, -.3), ST)],
  armure: ['Armure', () => P(BODY, '#b9c4d6', ST) + P('M60 94v30M34 108c14 6 38 6 52 0', 'none', ST) + C(31, 106, 9, '#dfe6f1', ST) + C(89, 106, 9, '#dfe6f1', ST)], medaille: ['Médaille', c => P(BODY, c, ST) + P('M46 94l14 16 14-16', 'none', 'stroke="#ff4d6d" stroke-width="5"') + C(60, 114, 8, '#ffc21a', ST)]
};
export const PARTS = { kind: KINDS, eyes: EYES, mouth: MOUTHS, hair: HAIR, hat: HATS, specs: SPECS, wear: WEAR };
const nameOf = v => v.label || v[0];
export const partList = k => Object.entries(PARTS[k]).map(([id, v]) => [id, nameOf(v)]);
// Humeurs de la mascotte et des adversaires
const MOOD = { joie: ['joie', 'rire'], choc: ['choc', 'oh'], triste: ['triste', 'moue'], stress: ['choc', 'crispe'], dodo: ['dodo', 'neutre'], malin: ['malin', 'coin'], amour: ['etoile', 'rire'] };

export const BASE = { kind: 'pion', skin: '#fff0d6', eyes: 'rond', mouth: 'sourire', hair: 'sans', hairC: '#6b3f2a', hat: 'sans', hatC: '#ff5d73', specs: 'sans', specsC: '#2a1438', wear: 'uni', wearC: '#7a5cff', bg: '#ffb84d' };
const isHex = v => /^#[0-9a-f]{6}$/i.test(v);
// Tout ce qui vient d'ailleurs (partie en ligne, sauvegarde) repasse par ici
export function cleanLook(o) {
  const r = { ...BASE }; if (!o || typeof o !== 'object') return r;
  for (const k in BASE) { const v = o[k]; if (PARTS[k] ? typeof v === 'string' && Object.hasOwn(PARTS[k], v) : typeof v === 'string' && isHex(v)) r[k] = v; }
  return r;
}
export function drawChar(look, { mood = '', bg = true, cls = '' } = {}) {
  const o = cleanLook(look), K = KINDS[o.kind], id = `av${++uid}`, [ey, mo] = MOOD[mood] || [o.eyes, o.mouth], M = MOUTHS[mo], dy = (K.top - 34), my = K.my || 0;
  const covered = ['bonnet', 'casquette', 'haut', 'toque', 'mage', 'pirate', 'cornes', 'couronne'].includes(o.hat);
  const hair = HAIR[o.hair], hairBack = hair[2] ? hair[2](o.hairC) : '', wear = WEAR[o.wear];
  const cheeks = ['robot', 'cavalier'].includes(o.kind) ? '' : `<g fill="#ff7f8f" opacity=".42"><ellipse cx="39" cy="69" rx="5" ry="3.200"/><ellipse cx="81" cy="69" rx="5" ry="3.200"/></g>`;
  return `<svg class="char ${cls} ${mood && `m-${mood}`}" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="${id}"><path d="${K.s}"/></clipPath></defs>${bg ? `<rect width="120" height="120" fill="${o.bg}"/><circle cx="60" cy="66" r="50" fill="#fff" opacity=".18"/>` : ''}
    <g class="ch-body" transform="${['fete', 'couronne', 'mage', 'haut', 'toque', 'bonnet'].includes(o.hat) || o.hair === 'chignon' || o.kind === 'robot' ? 'translate(7.800 16) scale(.87)' : 'translate(0 6)'}">${wear[2] ? wear[2](o.wearC) : ''}${o.kind === 'fantome' ? '' : wear[1](o.wearC)}<g class="ch-head">${o.hair === 'chignon' && covered ? '' : hairBack}${K.back ? K.back(o.skin) : ''}${P(K.s, o.skin, ST)}
    <g clip-path="url(#${id})"><path d="M80 20h30v80H60c22-8 30-40 20-80z" fill="${LINE}" opacity=".1"/><ellipse cx="46" cy="40" rx="9" ry="5" fill="#fff" opacity=".5" transform="rotate(-30 46 40)"/></g>${K.over ? K.over(o.skin) : ''}${cheeks}
    <g class="ch-eyes">${EYES[ey][1](48)}${EYES[ey][1](72)}</g><g transform="translate(0 ${my})">${P(M[1], M[2], ST)}${mo === 'langue' ? P('M60 75h7c1 8-7 8-7 0z', '#ff7f96', `${ST} stroke-width="2"`) : ''}</g>
    ${covered && o.hair !== 'long' ? `<svg x="0" y="${36 + dy}" width="120" height="60" viewBox="0 ${36 + dy} 120 60">${hair[1](o.hairC)}</svg>` : hair[1](o.hairC)}${SPECS[o.specs][1](o.specsC)}<g transform="translate(0 ${dy})">${HATS[o.hat][1](o.hatC)}</g></g></g></svg>`;
}
// Personnages des adversaires
const mk = (kind, skin, bg, more) => ({ ...BASE, kind, skin, bg, ...more });
export const CAST = {
  Pousse: mk('pion', '#a8e08a', '#fff0a8', { hat: 'fleurs', hatC: '#ff9fc4', wearC: '#4fae6a', eyes: 'grand' }), Lucie: mk('chat', '#ffc98a', '#bfe6ff', { wear: 'raye', wearC: '#e8456b', eyes: 'grand' }), Marc: mk('humain', '#f2c6a0', '#ffd27a', { hair: 'court', hairC: '#7a4a2a', wear: 'capuche', wearC: '#3d8bff' }),
  'Inès': mk('humain', '#d99a6c', '#ffb3c7', { hair: 'long', hairC: '#3a1f2e', wear: 'echarpe', wearC: '#25b89a', specs: 'rondes', specsC: '#3a1f2e' }), Karim: mk('humain', '#b97a50', '#a8e0d2', { hair: 'boucle', hairC: '#22161a', wear: 'costume', wearC: '#33508c', mouth: 'coin' }), Sofia: mk('humain', '#ffd9bd', '#cdb8ff', { hair: 'chignon', hairC: '#c2442e', wear: 'noeud', wearC: '#7a3cc8', eyes: 'malin' }),
  Viktor: mk('ours', '#a9795a', '#9fc4e8', { hat: 'bonnet', hatC: '#d8334f', wear: 'medaille', wearC: '#33415c', mouth: 'neutre' }), Alex: mk('dragon', '#6fcf97', '#ffcf8a', { wear: 'armure', eyes: 'malin', mouth: 'coin' }), Titan: mk('robot', '#9fb2d6', '#5b2bb8', { specs: 'visiere', specsC: '#ff3fa8', wear: 'cape', wearC: '#d8334f', mouth: 'neutre' })
};
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
export function castOf(name) {
  if (Object.hasOwn(CAST, name)) return CAST[name];
  const at = (l, k) => l[hash(name + k * 7919) % l.length], ks = k => Object.keys(PARTS[k]);
  const kind = at(ks('kind'), 1);
  return mk(kind, kind === 'humain' ? at(['#ffd9bd', '#f2c6a0', '#d99a6c', '#a86a44', '#7a4a30'], 3) : at(['#ffd27a', '#ff9f9f', '#9fdcc0', '#a9c4ff', '#d8b4ff', '#fff0d6'], 3), at(['#ffd27a', '#bfe6ff', '#cdb8ff', '#a8e0d2', '#ffb3c7'], 5), { hair: kind === 'humain' ? at(ks('hair').slice(1), 2) : 'sans', hairC: at(['#22161a', '#7a4a2a', '#c2442e', '#e2b04a'], 4), hat: at(['sans', 'sans', 'bonnet', 'casquette', 'haut', 'audio', 'pirate'], 6), hatC: at(['#ff5d73', '#3d8bff', '#25b89a', '#7a3cc8'], 7), wear: at(['uni', 'raye', 'noeud', 'echarpe', 'costume', 'capuche'], 8), wearC: at(['#ff5d73', '#3d8bff', '#25b89a', '#7a3cc8', '#ff9d2e'], 9), eyes: at(['rond', 'grand', 'malin'], 4), specs: at(['sans', 'sans', 'sans', 'rondes', 'soleil', 'monocle'], 3) });
}

// ---------- Décorations d'avatar, bannières ----------
export const FRAMES = { sans: 'Aucune', anneau: 'Anneau doré', fleurs: 'Guirlande', neon: 'Cercle néon', etoiles: 'Étoiles', glace: 'Cristaux', bulles: 'Bulles', flammes: 'Flammes', laurier: 'Lauriers', eclairs: 'Éclairs', arc: 'Arc-en-ciel', royal: 'Royale' };
const around = (n, f, r = 50) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return `<g transform="translate(${(60 + Math.sin(a) * r).toFixed(1)} ${(60 - Math.cos(a) * r).toFixed(1)}) rotate(${(i / n * 360).toFixed(0)})">${f(i)}</g>`; }).join('');
const STAR = 'M0-7l2 4.700 5 .5-3.800 3.400 1.100 5L0 4l-4.300 2.600 1.100-5L-7-1.800l5-.5z';
const RING = (c, w = 5) => `<circle cx="60" cy="60" r="50" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const FRAME = {
  anneau: () => RING('#8a5a00', 8) + RING('#ffc83a', 5) + around(8, () => C(0, 0, 3.200, '#fff3c4', 'stroke="#8a5a00" stroke-width="1.500"')),
  fleurs: () => RING('#4fae6a', 4) + around(12, i => `<g>${[0, 72, 144, 216, 288].map(a => C((4 * Math.cos(a * .01745)).toFixed(1), (4 * Math.sin(a * .01745)).toFixed(1), 3.100, ['#ff9fc4', '#fff', '#ffcf5a'][i % 3])).join('')}${C(0, 0, 2.400, '#ff9d2e')}</g>`),
  neon: () => `<circle cx="60" cy="60" r="50" fill="none" stroke="#19d8f5" stroke-opacity=".35" stroke-width="9"/>${RING('#19d8f5', 3)}<circle cx="60" cy="60" r="50" fill="none" stroke="#ff3fa8" stroke-width="5" stroke-dasharray="40 65" stroke-linecap="round"/>`,
  etoiles: () => RING('#5b2bb8', 4) + around(10, i => P(STAR, i % 2 ? '#fff' : '#ffc83a', `stroke="#5b2bb8" stroke-width="1.500" transform="scale(${i % 2 ? .8 : 1.200})"`)),
  glace: () => RING('#8fd8f5', 4) + around(14, i => P(`M0 ${i % 2 ? -10 : -7}l4 8-4 5-4-5z`, i % 2 ? '#fff' : '#bfeaff', 'stroke="#1c5173" stroke-width="1.500"')),
  bulles: () => around(16, i => C(0, 0, [6, 3.500, 5, 2.600][i % 4], ['#ff8fb5', '#8fd8f5', '#ffcf5a', '#b79bff'][i % 4], 'stroke="#fff" stroke-width="1.200"')),
  flammes: () => RING('#ff5a1f', 5) + around(14, i => P(`M0 ${i % 2 ? -13 : -9}c5 6 6 9 4 13h-8c-2-4-1-6 1-7 1 1 2 0 3-6z`, i % 2 ? '#ff5a1f' : '#ffb21a')),
  laurier: () => [-1, 1].map(s => Array.from({ length: 8 }, (_, i) => { const a = Math.PI + s * (.25 + i * .33); return `<ellipse cx="${60 + Math.sin(a) * 50}" cy="${60 - Math.cos(a) * 50}" rx="8" ry="4" fill="${i % 2 ? '#ffd95a' : '#ffb21a'}" stroke="#7a4a00" stroke-width="1.500" transform="rotate(${(a * 57.3 + 90 + s * 32).toFixed(0)} ${60 + Math.sin(a) * 50} ${60 - Math.cos(a) * 50})"/>`; }).join('')).join(''),
  eclairs: () => RING('#2a2560', 5) + RING('#ffe14a', 2) + around(9, () => P('M2-10l-6 11h4l-2 8 7-11H1z', '#ffe14a', 'stroke="#2a2560" stroke-width="1.500"')),
  arc: () => ['#ff4d6d', '#ff9d2e', '#ffe14a', '#4fce7a', '#3d8bff', '#9a5cff'].map((c, i) => `<circle cx="60" cy="60" r="${55 - i * 2}" fill="none" stroke="${c}" stroke-width="2.200"/>`).join(''),
  royal: () => RING('#5b1030', 9) + RING('#ffc83a', 6) + around(12, i => i ? C(0, 0, 2.800, i % 2 ? '#ff4d6d' : '#25c9b0', 'stroke="#fff" stroke-width="1"') : '') + P('M42 16l-3-17 12 8 9-12 9 12 12-8-3 17z', '#ffc21a', 'stroke="#5b1030" stroke-width="2.500" stroke-linejoin="round"')
};
export const BANNERS = { univers: 'De l\'univers', fete: 'Grand Plateau', neon: 'Ville néon', ocean: 'Océan', damier: 'Damier', aurore: 'Aurore', jardin: 'Jardin', nuit: 'Nuit étoilée', bonbon: 'Confiserie', lave: 'Volcan', or: 'Salle du trône', legende: 'Légendes' };

export const avatarHtml = (look, frame = 'sans', o = {}) => `<span class="ava ${o.cls || ''}"><span class="ava-in">${drawChar(look, o)}</span>${FRAME[frame] ? `<svg class="ava-frame fr-${frame}" viewBox="0 0 120 120" aria-hidden="true">${FRAME[frame]()}</svg>` : ''}</span>`;
