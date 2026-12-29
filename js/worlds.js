// Univers visuels : identité, vocabulaire et jeux de pièces dessinés pour ChessM
import { drawSet } from './sets.js?v=14';
export const WORLDS = {
  fete: { label: 'Grand Plateau', desc: 'Jeu de société en famille', moment: 'Moment', tone: 'vif', bar: '#5b2bb8', squares: ['#fff0d2', '#f0925a'] },
  neon: { label: 'Néon', desc: 'Ville du futur, lumières vives', moment: 'Moment', tone: 'sombre', bar: '#0d0a24', squares: ['#5a55a8', '#2a2560'] },
  blocs: { label: 'Blocs', desc: 'Formes pleines, couleurs franches', moment: 'Moment', tone: 'vif', bar: '#1b2fa8', squares: ['#e8edfb', '#7b92da'] },
  ombres: { label: 'Théâtre d\'ombres', desc: 'Papier découpé, scène éclairée', moment: 'Acte', tone: 'sombre', bar: '#12123a', squares: ['#f7e2b6', '#c08045'] },
  faience: { label: 'Faïence', desc: 'Carreaux émaillés, bleu et safran', moment: 'Moment', tone: 'clair', bar: '#17508f', squares: ['#eef4f3', '#6ba3bd'] },
  carte: { label: 'Expédition', desc: 'Relief, sentiers et courbes de niveau', moment: 'Étape', tone: 'clair', bar: '#20503d', squares: ['#f0f0d6', '#7f9e61'] },
  glace: { label: 'Banquise', desc: 'Glace taillée, aurore boréale', moment: 'Moment', tone: 'clair', bar: '#143f5e', squares: ['#f3fbff', '#8dbfd9'] },
  bonbon: { label: 'Confiserie', desc: 'Sucré, rond et coloré', moment: 'Moment', tone: 'clair', bar: '#b0245f', squares: ['#fff3f6', '#ee9dbb'] },
  recif: { label: 'Récif', desc: 'Sous la mer, entre corail et bulles', moment: 'Moment', tone: 'vif', bar: '#073b57', squares: ['#e2f6ef', '#4fb3b8'] },
  orbite: { label: 'Orbite', desc: 'Fusées, planètes et étoiles', moment: 'Étape', tone: 'sombre', bar: '#0b0a1f', squares: ['#cfc9f2', '#7f74c9'] },
  jungle: { label: 'Jungle', desc: 'Des animaux à la place des pièces', moment: 'Étape', tone: 'vif', bar: '#0f3d26', squares: ['#f6eec4', '#86b354'] },
  arcade: { label: 'Arcade', desc: 'Pixels et bornes de jeu', moment: 'Niveau', tone: 'vif', bar: '#14143c', squares: ['#ffe9b0', '#f08a4b'] },
  manoir: { label: 'Manoir hanté', desc: 'Fantômes gentils et citrouilles', moment: 'Moment', tone: 'sombre', bar: '#150b26', squares: ['#e6d5f2', '#8f68b8'] },
  bulles: { label: 'Bande dessinée', desc: 'Gros traits, trames et couleurs vives', moment: 'Case', tone: 'clair', bar: '#111111', squares: ['#fffbea', '#5cc3ee'] },
  estampe: { label: 'Estampe', desc: 'Papier, encre et fleurs de cerisier', moment: 'Moment', tone: 'clair', bar: '#2a1f2b', squares: ['#f8ecd6', '#d99a92'] },
  craie: { label: 'Tableau noir', desc: 'Dessiné à la craie, comme en classe', moment: 'Leçon', tone: 'sombre', bar: '#1b3329', squares: ['#8fb7a0', '#4c7d66'] },
  palace: { label: 'Palace', desc: 'Art déco, marbre vert et laiton', moment: 'Acte', tone: 'sombre', bar: '#0e1716', squares: ['#efe3c6', '#5e9484'] },
  club: { label: 'Club', desc: 'Couleurs sobres, plateau de bois', moment: 'Moment', tone: 'sombre', bar: '#191c20', squares: ['#e6e1d6', '#8a8378'] }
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
    pawn: { s: `M12 38v-2.500c0-1 1-2 2-2h2.500a9 9 0 0 1 2-15.500 5.500 5.500 0 1 1 8 0 9 9 0 0 1 2 15.500H31c1 0 2 1 2 2V38z`, d: 'M16.500 32h12v1.800h-12z' },
    knight: { s: 'M12 38v-2.500c0-1 1-2 2-2h1.500c.5-6 5.500-8 5.500-13-2 2-5 4-8 3-2.500-.8-3-3.500-1.500-5.500L16.500 11l.5-5.500 5.500 4C31 10 34 16 34 23c0 4.500-1.500 7-2 10.500 1.500 0 2 1 2 2V38z', d: `${dot(19, 14.5, 1.5)}M27.500 17c2.500 2.500 2.500 5 0 8-2.500-3-2.500-5.500 0-8z` },
    bishop: { s: 'M12 38v-2.500c0-1 1-2 2-2h3c-.5-3-2.500-4.500-3.500-9-1.300-6 1-11.500 7-16.500a2.800 2.800 0 1 1 4 0c6 5 8.300 10.500 7 16.500-1 4.500-3 6-3.500 9h3c1 0 2 1 2 2V38z', d: 'M26.800 9.500l2.200 1.900-8.200 9.800-2.200-1.900zM15 26.500h15l-1 2.200H16z' },
    rook: { s: 'M12 38v-2.500c0-1 1-2 2-2h1.500V20L12 17V8.500h5.500V12H20V8.500h5V12h2.500V8.500H33V17l-3.500 3v13.500H31c1 0 2 1 2 2V38z', d: 'M22.500 20c1 3 2.200 4.300 5 5.500-2.800 1.200-4 2.500-5 5.500-1-3-2.200-4.300-5-5.500 2.800-1.200 4-2.500 5-5.500z' },
    queen: { s: `M12 38v-2.500c0-1 1-2 2-2h1.500C11.500 27 9.500 20.500 9.500 14l6 5L17.500 9l5 8 5-8 2 10 6-5c0 6.500-2 13-6 19.500H31c1 0 2 1 2 2V38z${dot(9.5, 12, 2.2)}${dot(17.5, 7, 2.2)}${dot(27.5, 7, 2.2)}${dot(35.5, 12, 2.2)}`, d: 'M22.500 19c1 3.500 2.500 5 6 6-3.500 1-5 2.500-6 6-1-3.500-2.500-5-6-6 3.500-1 5-2.500 6-6z' },
    king: { s: 'M12 38v-2.500c0-1 1-2 2-2h3c0-4-2-6-4-9.500-4-7 1-13 7.700-10.500V10h-3.400V6.500h3.400V3h3.600v3.500h3.400V10h-3.400v3.500C31 11 36 17 32 24c-2 3.500-4 5.500-4 9.500h3c1 0 2 1 2 2V38z', d: 'M22.500 17c1 3.800 2.500 5.500 6.500 6.500-4 1-5.500 2.700-6.500 6.500-1-3.800-2.500-5.500-6.500-6.500 4-1 5.500-2.700 6.500-6.500z' }
  },
  // Jouets ronds : un visage par pièce
  fete: {
    pawn: { s: 'M22.500 5.500a8.800 8.800 0 0 1 6 15.300C30 27 35 28 35 35.500c0 2-1 3.500-3 3.500H13c-2 0-3-1.500-3-3.500C10 28 15 27 16.500 20.800A8.800 8.800 0 0 1 22.500 5.500z', f: [22.5, 14, 3.1] },
    knight: { s: 'M15 7.500c.5-3 4-3 5 0C30 6 36 14 35.500 24c-.2 4-1.500 7-1.500 11.500 0 2-1 3.500-3 3.500H15c-2 0-3-1.500-3-3.500 0-5 6-7 6-11-3 2-6 2.500-8.500 1C6 23.500 7 19.500 9 17z', f: [17.5, 14.5, 0], d: 'M31 14c3 5 3 12 1 18-1-6-1-12-1-18z' },
    bishop: { s: 'M22.500 3a3 3 0 0 1 2.600 4.500C32 12 35 18 33 24c-.8 2.500-3 4-3 4 1 4 4.500 4 4.500 8 0 2-1 3-3 3h-18c-2 0-3-1-3-3 0-4 3.500-4 4.500-8 0 0-2.200-1.500-3-4-2-6 1-12 7.900-16.500A3 3 0 0 1 22.500 3z', f: [22.5, 20, 3.4], d: 'M27 9.500l1.800 1.600-4.300 4.800-1.800-1.600z' },
    rook: { s: 'M11.500 6.500h4c1 0 1.500.5 1.500 1.500v2.500h3V8c0-1 .5-1.500 1.500-1.500h2c1 0 1.500.5 1.500 1.500v2.500h3V8c0-1 .5-1.500 1.500-1.500h4c1 0 1.500.5 1.500 1.500v8c0 2-3 3-3 5v7c0 3 3.500 3.500 3.500 8 0 2-1 3-3 3h-20c-2 0-3-1-3-3 0-4.500 3.500-5 3.500-8v-7c0-2-3-3-3-5V8c0-1 .5-1.500 1.500-1.500z', f: [22.5, 22.5, 3.6] },
    queen: { s: `M9 13l6.500 5L18 9.500l4.500 7 4.500-7 2.500 8.500 6.500-5c1 6-1.500 11-3.500 15 .5 3 3 4 3 7.500 0 2-1 3-3 3h-20c-2 0-3-1-3-3 0-3.500 2.500-4.500 3-7.500-2-4-4.500-9-3.500-15z${dot(8.5, 11, 2.8)}${dot(17.8, 7, 2.8)}${dot(27.2, 7, 2.8)}${dot(36.5, 11, 2.8)}`, f: [22.5, 24.5, 3.8] },
    king: { s: 'M20.500 2.500h4v3.300h3.300v4h-3.300v3C32 11 37.500 15 36 22c-.7 3-2.500 4.500-3.500 6.500.5 3 2.500 4 2.500 7.500 0 2-1 3-3 3H13c-2 0-3-1-3-3 0-3.500 2-4.500 2.500-7.500-1-2-2.800-3.500-3.500-6.500-1.500-7 4-11 11.500-9.200v-3h-3.300v-4h3.300z', f: [22.5, 22, 4] }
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

const FROM = { neon: 'faience', glace: 'carte', bonbon: 'fete' };
const INKS = {
  fete: { w: ['#fffaf0', '#3b1d5e', '#ff9d2e'], b: ['#4b2a86', '#1f0f3d', '#ffb938'], sw: [2.1, 2.1] },
  bonbon: { w: ['#fffdfd', '#8c1d4f', '#ff8fb5'], b: ['#8c1d4f', '#4a0c29', '#ffc2d6'], sw: [2.1, 2.1] },
  neon: { w: ['#e8feff', '#19d8f5', '#0aa5c9'], b: ['#1a0a30', '#ff3fa8', '#ff3fa8'], sw: [2, 2] },
  glace: { w: ['#ffffff', '#1c5173', '#58b7dc'], b: ['#1b4766', '#e6f8ff', '#8fe3ff'], sw: [1.6, 1.1] },
  blocs: { w: ['#ffffff', '#14173a', '#ff5a4d'], b: ['#14173a', '#ffffff', '#ffd02e'], sw: [1.8, 1.1] },
  ombres: { w: ['#fff8e6', '#3a1a3c', '#e08a2c'], b: ['#1d0f33', '#ffcf73', '#ffcf73'], sw: [1.5, 0.7] },
  faience: { w: ['#ffffff', '#17508f', '#efa81c'], b: ['#123a6b', '#ffffff', '#ffc94a'], sw: [1.9, 1.2] },
  recif: { w: ['#fffaf0', '#0b3a55', '#ff8a6b'], b: ['#0e4a6b', '#03202f', '#ffc46b'], sw: [2, 2] },
  orbite: { w: ['#ffffff', '#1c1746', '#ff9f45'], b: ['#30246e', '#0d0926', '#7ef0d0'], sw: [2, 2] },
  jungle: { w: ['#fff8e2', '#2f2410', '#ff9234'], b: ['#4a3020', '#170d05', '#ffb02e'], sw: [2, 2] },
  arcade: { w: ['#ffffff', '#1b1b3a', '#ffb400'], b: ['#43308a', '#120d2c', '#ff5d8f'], sw: [1, 1] },
  manoir: { w: ['#ffffff', '#2a1440', '#ff8a1f'], b: ['#3d2061', '#12061f', '#8cf06a'], sw: [2, 2] },
  bulles: { w: ['#ffffff', '#111111', '#ffb400'], b: ['#23339c', '#0b0b14', '#ff4b4b'], sw: [2.4, 2.4] },
  estampe: { w: ['#fff6e0', '#2a1f2b', '#c23b3b'], b: ['#2a1f2b', '#0f0a10', '#f0c869'], sw: [1.7, 1.7] },
  craie: { w: ['#fbfaf2', '#22372e', '#e08a2c'], b: ['#1b2c25', '#fff0a8', '#ffd05c'], sw: [1.7, 2.1] },
  palace: { w: ['#fff8e6', '#7a5516', '#c9982f'], b: ['#15181a', '#e0b558', '#e0b558'], sw: [2, 2] },
  carte: { w: ['#fffdf2', '#33291c', '#d23b2a'], b: ['#33291c', '#fffdf2', '#f0b43a'], sw: [1.5, 1] }
};

// Couleur personnelle : mêmes silhouettes, encres et détails recolorés
const paintInks = (world, p) => {
  const { w, b, sw } = INKS[world];
  return world === 'neon' ? { w: [w[0], p.soft, p.mid], b: [b[0], p.pop, p.pop], sw } : { w: [w[0], p.dark, p.mid], b: [p.dark, b[1], p.soft], sw };
};
function pieceSvg(world, type, side, inks) {
  const [fill, line, mark] = inks[side], sw = inks.sw[side === 'w' ? 0 : 1];
  const own = drawSet(world, type, { fill, line, mark, sw, dark: side === 'b' }, SHAPES);
  if (own) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2.6 1.4 39.8 39.8">${own}</svg>`;
  const shape = FROM[world] || world, { s, d, f } = SHAPES[shape][type];
  // Expédition : la moitié droite est ombrée, comme un versant sur une carte en relief
  const relief = shape === 'carte' ? `<clipPath id="r"><path d="M22.500 0H45v45H22.500z"/></clipPath><path d="${s}" fill="${world === 'glace' ? (side === 'w' ? '#c9e8f6' : '#2f6d94') : side === 'w' ? '#d8d0b4' : '#5c4a33'}" clip-path="url(#r)"/>` : '';
  const glow = world === 'neon' ? `<path d="${s}" fill="none" stroke="${line}" stroke-opacity=".38" stroke-width="5" stroke-linejoin="round"/>` : '';
  // Jouets : reflet, yeux et sourire
  const shine = f ? `<clipPath id="c"><path d="${s}"/></clipPath><g clip-path="url(#c)"><path d="M30 2h14v40H26c8-8 8-26 4-40z" fill="${line}" opacity=".13"/><path d="M12 38c-4-9 1-24 9-33-13 1-19 24-9 33z" fill="#fff" opacity="${side === 'w' ? 0 : .22}"/></g>` : '';
  const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="${side === 'w' ? 1.75 : 2.3}" fill="${side === 'w' ? line : '#fff'}"/><circle cx="${x + (side === 'w' ? .6 : .3)}" cy="${y - (side === 'w' ? .6 : 0)}" r="${side === 'w' ? .6 : 1.15}" fill="${side === 'w' ? '#fff' : line}"/>`;
  const face = f ? (f[2] ? `${eye(f[0] - f[2], f[1])}${eye(f[0] + f[2], f[1])}<path d="M${f[0] - 2.2} ${f[1] + 3.2}q2.200 2.400 4.400 0" fill="none" stroke="${side === 'w' ? line : '#fff'}" stroke-width="1.300" stroke-linecap="round"/><g fill="${mark}" opacity=".75"><circle cx="${f[0] - f[2] - 2.1}" cy="${f[1] + 2.6}" r="1.100"/><circle cx="${f[0] + f[2] + 2.1}" cy="${f[1] + 2.6}" r="1.100"/></g>` : `${eye(f[0], f[1])}<circle cx="10.800" cy="20.500" r=".9" fill="${side === 'w' ? line : '#fff'}"/>`) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2.6 1.4 39.8 39.8">${glow}<path d="${s}" fill="${fill}"/>${shine}${relief}<path d="${s}" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"/>${d ? `<path d="${d}" fill="${mark}"/>` : ''}${face}</svg>`;
}

// Jeu de tournoi : silhouettes classiques recadrées, à l'encre de l'univers
const TINT = { recif: '#0b3a55', orbite: '#1c1746', jungle: '#2f2410', arcade: '#1b1b3a', manoir: '#2a1440', bulles: '#111111', estampe: '#2a1f2b', craie: '#16241e', palace: '#15181a', fete: '#3b1d5e', neon: '#12082a', glace: '#12344c', bonbon: '#5e1236', club: '#17181a', blocs: '#14173a', ombres: '#2a1230', faience: '#102c50', carte: '#2b2417' };
let raw = null;
function clearCss(ink, on = ON) {
  raw ||= [...document.styleSheets].filter(s => s.href?.includes('lib/pieces.css')).flatMap(s => [...s.cssRules])
    .map(r => [r.selectorText, atob(r.style.backgroundImage.replace(/^[^,]*,|["')]+$/g, ''))]);
  return raw.map(([sel, svg]) => {
    const one = svg.replace('width="45" height="45"', `viewBox="3.4 3.9 38.2 38.2" fill="${ink}"`).replaceAll('#000', ink).replaceAll('#ececec', '#ffffff');
    return `${on.map(o => `${o}${sel}`).join()}{background-image:url("data:image/svg+xml,${encodeURIComponent(one)}")}`;
  }).join('\n');
}
const ON = ['.board ', '.capt ', '.fig'];

const cache = {};
function pieceCss(world, scope = '', paint = null) {
  if (world === 'club') return cache[`club${scope}${paint?.dark}`] ||= clearCss(paint?.dark || TINT.club, [scope]);
  const inks = paint ? paintInks(world, paint) : INKS[world];
  return cache[world + scope + paint?.mid] ||= T.flatMap(t => [['w', 'white'], ['b', 'black']].map(([k, c]) =>
    `${scope}.piece.${t}.${c}{background-image:url("data:image/svg+xml,${encodeURIComponent(pieceSvg(world, t, k, inks))}")}`)).join('\n');
}

export function applyWorld(id, pieces, paint) {
  const w = WORLDS[id] || WORLDS.blocs;
  document.documentElement.dataset.world = WORLDS[id] ? id : 'blocs';
  let st = document.getElementById('piece-set');
  if (!st) { st = document.createElement('style'); st.id = 'piece-set'; document.head.appendChild(st); }
  // Les aperçus gardent toujours les pièces de leur propre univers
  // Sur le plateau : pièces de l'univers, ou celles choisies dans les paramètres
  const own = pieces === 'world' ? '' : WORLDS[pieces] ? ON.map(o => pieceCss(pieces, o, paint)).join('\n') : (cache[`${pieces}${id}${paint?.dark}`] ||= clearCss(pieces === 'classic' ? '#000' : paint?.dark || TINT[id] || TINT.blocs));
  st.textContent = pieceCss(id, '', paint) + '\n' + own + '\n' + Object.keys(WORLDS).map(k => pieceCss(k, `.pv-${k} `)).join('\n');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', w.bar);
}

export const worldPreview = id => `<span class="wprev pv-${id}" aria-hidden="true" style="--a:${WORLDS[id].squares[0]};--b:${WORLDS[id].squares[1]}"><i class="piece knight white"></i><i class="piece queen black"></i></span>`;
