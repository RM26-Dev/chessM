// Univers visuels : identité, vocabulaire et jeux de pièces dessinés pour ChessM
export const WORLDS = {
  blocs: { label: 'Blocs', desc: 'Formes pleines, couleurs franches', moment: 'Moment', bar: '#1b2fa8', squares: ['#e8edfb', '#7b92da'] },
  ombres: { label: 'Théâtre d\'ombres', desc: 'Papier découpé, scène éclairée', moment: 'Acte', bar: '#12123a', squares: ['#f7e2b6', '#c08045'] },
  faience: { label: 'Faïence', desc: 'Carreaux émaillés, bleu et safran', moment: 'Moment', bar: '#17508f', squares: ['#eef4f3', '#6ba3bd'] },
  carte: { label: 'Expédition', desc: 'Relief, sentiers et courbes de niveau', moment: 'Étape', bar: '#20503d', squares: ['#f0f0d6', '#7f9e61'] }
};

const T = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

// s : silhouette, d : détail (ajouré, émaillé ou coloré selon l'univers)
const SHAPES = {
  // Le détail rappelle le déplacement : croix pour la tour, diagonales pour le fou, étoile pour la dame
  blocs: {
    pawn: { s: `M17 20h11l6 18H11z${dot(22.5, 14, 7)}`, d: 'M22.5 25l4 7h-8z' },
    knight: { s: 'M14 15l2.5-9L23 11a12 12 0 0 1 12 12v15H18V27H9v-9z', d: dot(19.5, 18, 2) },
    bishop: { s: 'M22.5 4C31.500 12 34 22 34 38H11C11 22 13.500 12 22.500 4z', d: 'M17.600 20.500l4.900 4.900 4.900-4.900 2.200 2.200-4.900 4.900 4.900 4.900-2.200 2.200-4.900-4.900-4.900 4.900-2.200-2.200 4.900-4.900-4.900-4.900z' },
    rook: { s: 'M10 8h6.500v5.500h3V8h6v5.500h3V8H35v30H10z', d: 'M20.900 18.500h3.200v5.400h5.400v3.200h-5.400v5.400h-3.200v-5.400h-5.400v-3.200h5.400z' },
    queen: { s: 'M7.500 9l8 8.500 7-12 7 12 8-8.500v15.500a15 13.500 0 0 1-30 0z', d: 'M22.500 17.500l1.700 5 4.800-2.200-2.200 4.700 5 1.700-5 1.700 2.200 4.700-4.800-2.100-1.700 4.900-1.700-4.900-4.800 2.100 2.200-4.700-5-1.700 5-1.700-2.200-4.700 4.800 2.200z' },
    king: { s: 'M20.300 3h4.400v4h4v4.400h-4V17H36v21H9V17h11.300v-5.600h-4V7h4z', d: 'M17.500 22.500h10v10h-10z' }
  },
  ombres: {
    pawn: { s: 'M22.500 8a6.200 6.200 0 0 1 3.900 11C29 24 30 31 33 38H12c3-7 4-14 6.600-19A6.200 6.200 0 0 1 22.500 8z', d: 'M22.500 24c2 3 2 7 0 10-2-3-2-7 0-10z' },
    knight: { s: 'M13 38c0-9 8-11 7.500-17.500-2 2-5 4-8 4L9 20.500l7.500-9L17.500 5l5 4.500C31 9.500 35.500 17 35.500 26c0 4-1 8-1 12z', d: `${dot(20, 15, 1.5)}M28 15c4 5 4.500 11 3.500 17-1.500-6-2.500-11-3.500-17zM24.500 20c2 5 1.500 9-.5 13-.7-5-.5-9 .5-13z` },
    bishop: { s: 'M22.500 4c6.500 6 9 11.500 7.500 17-1 3-2.500 4.500-2.500 4.500L32.500 38h-20l5-12.500S16 24 15 21c-1.500-5.500 1-11 7.500-17z', d: 'M24.500 10.500l1.800 1.600-6 7.400-1.800-1.500zM22.500 28l2 7h-4z' },
    rook: { s: 'M11 8h5.500v4h3.700V8h4.600v4h3.700V8H34v10l-3.500 3.500L33 38H12l2.500-16.500L11 18z', d: 'M19.200 35v-7a3.300 3.300 0 0 1 6.600 0v7zM21 17.500h3v4h-3z' },
    queen: { s: `M9.500 14l6 8.500L18 10l4.500 10.500L27 10l2.500 12.500 6-8.500-3.500 17 2 7H11l2-7z${dot(9, 12, 2.4)}${dot(18, 8, 2.4)}${dot(27, 8, 2.4)}${dot(36, 12, 2.4)}`, d: 'M22.500 23l3.200 4.500-3.200 4.500-3.200-4.500zM16 30l2 2.500h-3zM29 30l1 2.500h-3z' },
    king: { s: 'M20.800 3h3.400v3.600h3.600V10h-3.600v3.500C30 11 36 14 36 20c0 5-4 7-5 11l2 7H12l2-7c-1-4-5-6-5-11 0-6 6-9 11.800-6.500V10h-3.600V6.600h3.600z', d: 'M20.500 18c0 5-1 9-3 12-3-4-4-7-4-10 0-3 4-4 7-2zM24.500 18c0 5 1 9 3 12 3-4 4-7 4-10 0-3-4-4-7-2z' }
  },
  faience: {
    pawn: { s: `M12 38v-2.500c0-1 1-2 2-2h2.500a9 9 0 0 1 2-15.500 5.500 5.500 0 1 1 8 0 9 9 0 0 1 2 15.500H31c1 0 2 1 2 2V38z`, d: 'M22.500 21c1 2.500 2 3.500 4.500 4.500-2.500 1-3.500 2-4.500 4.500-1-2.500-2-3.500-4.500-4.500 2.500-1 3.500-2 4.500-4.500z' },
    knight: { s: 'M12 38v-2.500c0-1 1-2 2-2h1.500c.5-6 5.500-8 5.500-13-2 2-5 4-8 3-2.500-.8-3-3.500-1.500-5.500L16.500 11l.5-5.500 5.500 4C31 10 34 16 34 23c0 4.500-1.500 7-2 10.500 1.500 0 2 1 2 2V38z', d: `${dot(19, 14.5, 1.5)}M27.500 17c2.500 2.500 2.500 5 0 8-2.500-3-2.500-5.500 0-8z` },
    bishop: { s: 'M12 38v-2.500c0-1 1-2 2-2h3c-.5-3-2.500-4.500-3.500-9-1.300-6 1-11.500 7-16.500a2.800 2.800 0 1 1 4 0c6 5 8.300 10.500 7 16.500-1 4.500-3 6-3.500 9h3c1 0 2 1 2 2V38z', d: 'M22.500 14c1.500 4 3 5.500 6.500 7-3.500 1.500-5 3-6.500 7-1.500-4-3-5.500-6.500-7 3.500-1.500 5-3 6.500-7z' },
    rook: { s: 'M12 38v-2.500c0-1 1-2 2-2h1.500V20L12 17V8.500h5.500V12H20V8.500h5V12h2.500V8.500H33V17l-3.500 3v13.500H31c1 0 2 1 2 2V38z', d: 'M22.500 20c1 3 2.200 4.300 5 5.500-2.800 1.200-4 2.500-5 5.500-1-3-2.200-4.300-5-5.500 2.800-1.200 4-2.500 5-5.500z' },
    queen: { s: `M12 38v-2.500c0-1 1-2 2-2h1.500C11.500 27 9.500 20.500 9.500 14l6 5L17.500 9l5 8 5-8 2 10 6-5c0 6.500-2 13-6 19.500H31c1 0 2 1 2 2V38z${dot(9.5, 12, 2.2)}${dot(17.5, 7, 2.2)}${dot(27.5, 7, 2.2)}${dot(35.5, 12, 2.2)}`, d: 'M22.500 19c1 3.500 2.500 5 6 6-3.500 1-5 2.500-6 6-1-3.500-2.500-5-6-6 3.500-1 5-2.500 6-6z' },
    king: { s: 'M12 38v-2.500c0-1 1-2 2-2h3c0-4-2-6-4-9.500-4-7 1-13 7.700-10.500V10h-3.400V6.500h3.400V3h3.600v3.500h3.400V10h-3.400v3.500C31 11 36 17 32 24c-2 3.500-4 5.500-4 9.500h3c1 0 2 1 2 2V38z', d: 'M22.500 17c1 3.800 2.500 5.500 6.500 6.500-4 1-5.500 2.700-6.500 6.500-1-3.800-2.500-5.500-6.500-6.500 4-1 5.500-2.700 6.500-6.500z' }
  },
  carte: {
    pawn: { s: 'M22.500 7l6.500 6-2.500 7L31 33l3 5H11l3-5 4.500-13L16 13z', d: 'M19 25h7l1 3.500h-9z' },
    knight: { s: 'M17 5l4.500 5L29 12l6 9v17H12l3-8 6.500-7-1-4-6.500 4-4.500-3L11 15l5.500-4z', d: 'M17.500 13.500l3 1-2 2z' },
    bishop: { s: 'M22.500 4L31 15l-1.500 7-3 3.500L31 33l3 5H11l3-5 4.500-7.500-3-3.500L14 15z', d: 'M24.500 10l2 2.600-6 8-2-2.600z' },
    rook: { s: 'M11 8h6v4.500h3V8h5v4.500h3V8h6v10l-3.500 3.500L31.500 32l3 6h-24l3-6 1-10.500L11 18z', d: 'M20 24l2.500-3 2.500 3v6h-5z' },
    queen: { s: 'M8 11l7 8.500L17 7l5.500 10.500L28 7l2 12.500L37 11l-4.500 19L35 38H10l2.500-8z', d: 'M22.500 20.500l1.800 4.200 4.200 1.800-4.200 1.800-1.800 4.200-1.800-4.200-4.200-1.800 4.200-1.800z' },
    king: { s: 'M20.700 3h3.600v3.500h3.500v3.600h-3.500V13l8.200 1.500L36 21l-4.500 9.500L34 38H11l2.500-7.500L9 21l3.500-6.500 8.200-1.500v-2.900h-3.500V6.500h3.500z', d: 'M22.500 18l6 9.500h-12z' }
  }
};

const INKS = {
  blocs: { w: ['#ffffff', '#14173a', '#ff5a4d'], b: ['#14173a', '#ffffff', '#ffd02e'], sw: [1.8, 1.1] },
  ombres: { w: ['#fff8e6', '#3a1a3c', '#e08a2c'], b: ['#1d0f33', '#ffcf73', '#ffcf73'], sw: [1.5, 0.7] },
  faience: { w: ['#ffffff', '#17508f', '#efa81c'], b: ['#123a6b', '#ffffff', '#ffc94a'], sw: [1.9, 1.2] },
  carte: { w: ['#fffdf2', '#33291c', '#d23b2a'], b: ['#33291c', '#fffdf2', '#f0b43a'], sw: [1.5, 1] }
};

function pieceSvg(world, type, side) {
  const { s, d } = SHAPES[world][type], [fill, line, mark] = INKS[world][side], sw = INKS[world].sw[side === 'w' ? 0 : 1];
  // Expédition : la moitié droite est ombrée, comme un versant sur une carte en relief
  const relief = world === 'carte' ? `<clipPath id="r"><path d="M22.500 0H45v45H22.500z"/></clipPath><path d="${s}" fill="${side === 'w' ? '#d8d0b4' : '#5c4a33'}" clip-path="url(#r)"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2.6 1.4 39.8 39.8"><path d="${s}" fill="${fill}"/>${relief}<path d="${s}" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"/><path d="${d}" fill="${mark}"/></svg>`;
}

// Jeu de tournoi : silhouettes classiques recadrées, à l'encre de l'univers
const TINT = { blocs: '#14173a', ombres: '#2a1230', faience: '#102c50', carte: '#2b2417' };
let raw = null;
function clearCss(ink) {
  raw ||= [...document.styleSheets].filter(s => s.href?.includes('lib/pieces.css')).flatMap(s => [...s.cssRules])
    .map(r => [r.selectorText, atob(r.style.backgroundImage.replace(/^[^,]*,|["')]+$/g, ''))]);
  return raw.map(([sel, svg]) => {
    const one = svg.replace('width="45" height="45"', `viewBox="3.4 3.9 38.2 38.2" fill="${ink}"`).replaceAll('#000', ink).replaceAll('#ececec', '#ffffff');
    return `${ON.map(o => `${o}${sel}`).join()}{background-image:url("data:image/svg+xml,${encodeURIComponent(one)}")}`;
  }).join('\n');
}
const ON = ['.board ', '.capt ', '.fig'];

const cache = {};
function pieceCss(world, scope = '') {
  return cache[world + scope] ||= T.flatMap(t => [['w', 'white'], ['b', 'black']].map(([k, c]) =>
    `${scope}.piece.${t}.${c}{background-image:url("data:image/svg+xml,${encodeURIComponent(pieceSvg(world, t, k))}")}`)).join('\n');
}

export function applyWorld(id, pieces) {
  const w = WORLDS[id] || WORLDS.blocs;
  document.documentElement.dataset.world = WORLDS[id] ? id : 'blocs';
  let st = document.getElementById('piece-set');
  if (!st) { st = document.createElement('style'); st.id = 'piece-set'; document.head.appendChild(st); }
  // Les aperçus gardent toujours les pièces de leur propre univers
  st.textContent = pieceCss(id) + '\n' + (pieces === 'world' ? '' : (cache[`${pieces}${id}`] ||= clearCss(pieces === 'classic' ? '#000' : TINT[id] || TINT.blocs)) + '\n') + Object.keys(WORLDS).map(k => pieceCss(k, `.pv-${k} `)).join('\n');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', w.bar);
}

export const worldPreview = id => `<span class="wprev pv-${id}" aria-hidden="true" style="--a:${WORLDS[id].squares[0]};--b:${WORLDS[id].squares[1]}"><i class="piece knight white"></i><i class="piece queen black"></i></span>`;
