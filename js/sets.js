// Jeux de pièces des univers récents, dessinés dans un carré de 45
const T = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const by = l => Object.fromEntries(T.map((t, i) => [t, l[i]]));

const body = (d, k) => `<path d="${d}" fill="${k.fill}" stroke="${k.line}" stroke-width="${k.sw}" stroke-linejoin="round"/>`;
const mark = (d, k, o = 1) => `<path d="${d}" fill="${k.mark}" opacity="${o}"/>`;
const trim = (d, k) => `<path d="${d}" fill="${k.mark}" stroke="${k.line}" stroke-width="1.500" stroke-linejoin="round"/>`;
const lines = (d, c, w = 1.5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eyes = (k, pts, r = 2) => pts.map(([x, y]) => k.dark ? `<circle cx="${x}" cy="${y}" r="${r + .5}" fill="#fff"/><circle cx="${x + .3}" cy="${y}" r="${r * .6}" fill="${k.line}"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.line}"/><circle cx="${x + .6}" cy="${y - .7}" r="${r * .35}" fill="#fff"/>`).join('');
const smile = (k, x, y, w = 2.4) => lines(`M${x - w} ${y}q${w} ${w} ${2 * w} 0`, k.dark ? '#fff' : k.line, 1.4);

// Couronnes communes aux personnages : perles pour la dame, croix pour le roi
const TIARA = `M11.500 4.500l5.500 4 5.500-6.500 5.500 6.500 5.500-4-2.200 9.500H13.700z`;
const CROWN = 'M20.900 1.800h3.200v2.400h2.400v2.900h-2.400v2l3.400 1.700 5-2.800-1.600 8H14.100l-1.600-8 5 2.800 3.400-1.700v-2h-2.400V4.200h2.400z';
const TOWER = 'M13 2.500h4.500v3H20.500v-3h4v3h3v-3H32V13H13z';

const PIXELS = by([
  '...........|...........|....###....|...#####...|...##o##...|...#####...|....###....|...#####...|....###....|...#####...|..#######..|..ooooooo..',
  '.....#.#...|....#####..|...#######.|..##o######|.##########|.#####.####|..##..#####|.....#####.|....#####..|...######..|..########.|..oooooooo.',
  '.....#.....|....###....|...###o#...|...##o##...|..##o####..|..#######..|...#####...|....###....|....###....|...#####...|..#######..|..ooooooo..',
  '.##.###.##.|.##.###.##.|.#########.|..#######..|...#####...|...##o##...|...##o##...|...#####...|...#####...|..#######..|.#########.|.ooooooooo.',
  'o....o....o|#...###...#|##..###..##|##.#####.##|###########|.#########.|.##o#o#o##.|..#######..|...#####...|..#######..|.#########.|.ooooooooo.',
  '.....o.....|....ooo....|.....o.....|..#######..|.#########.|###o###o###|.#########.|..#######..|...#####...|..#######..|.#########.|.ooooooooo.'
].map(s => s.split('|')));
function pixel(type, k) {
  const g = PIXELS[type], c = 2.75, at = (x, y) => g[y]?.[x] && g[y][x] !== '.' ? g[y][x] : null, out = { [k.line]: '', [k.fill]: '', [k.mark]: '' };
  for (let y = -1; y <= 12; y++) for (let x = -1; x <= 11; x++) {
    const v = at(x, y), edge = !v && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b));
    if (v || edge) out[v === '#' ? k.fill : v === 'o' ? k.mark : k.line] += `M${7.375 + x * c} ${4.4 + y * c}h${c}v${c}h${-c}z`;
  }
  return `<g shape-rendering="crispEdges">${Object.entries(out).map(([f, d]) => `<path d="${d}" fill="${f}" stroke="${f}" stroke-width=".15"/>`).join('')}</g>`;
}

const GHOST = 'M22.500 11c8.500 0 13 6 13 14.500V38l-4.300-2.800-4.400 3.300-4.300-3.300-4.300 3.300-4.400-3.300L9.500 38V25.500C9.500 17 14 11 22.500 11z';
const HAT = {
  bishop: 'M8 15.500c4-1.200 7-2 8.200-2.700L24.500 2l5 10.800c1.200.7 4 1.500 7.500 2.700-8 3.300-21 3.300-29 0z', rook: TOWER, queen: TIARA, king: CROWN
};
function ghost(type, k, shapes) {
  if (type === 'knight') { const s = shapes.fete.knight.s; return `${body(s, k)}${eyes(k, [[18, 14.500]], 2.200)}${lines('M31 13c3 6 3 13 1 19M27.500 34l2 2.500 2-2.500', k.mark, 1.800)}`; }
  const small = type === 'pawn', face = `${eyes(k, [[18.300, 23], [26.700, 23]], 2.300)}<ellipse cx="22.500" cy="29" rx="2" ry="2.600" fill="${k.dark ? k.mark : k.line}"/>`;
  return small ? `<g transform="translate(4.500 7.600) scale(.8)">${body(GHOST, { ...k, sw: k.sw * 1.25 })}${face}</g>` : `${body(GHOST, k)}${face}${trim(HAT[type], k)}`;
}

function koma(type, k, shapes) {
  const { s, d } = shapes.ombres[type];
  return `${body('M22.500 3.200L36.500 9.500 40.500 38.500h-36L8.500 9.500z', k)}${lines('M22.500 6.300L34 11.500l3.300 24.500H7.700L11 11.500z', k.mark, 1)}<g transform="translate(8.550 9.500) scale(.62)"><path d="${s}" fill="${k.dark ? k.mark : k.line}"/>${d ? `<path d="${d}" fill="${k.fill}"/>` : ''}</g>`;
}

function medal(type, k, shapes) {
  const { s, d } = shapes.blocs[type];
  return `<circle cx="22.500" cy="21.300" r="18.400" fill="${k.fill}" stroke="${k.line}" stroke-width="2"/><circle cx="22.500" cy="21.300" r="16.200" fill="none" stroke="${k.mark}" stroke-width="2.600" stroke-dasharray="4.240 4.240"/><circle cx="22.500" cy="21.300" r="13.800" fill="none" stroke="${k.line}" stroke-width=".9"/><g transform="translate(9.450 8.900) scale(.58)"><path d="${s}" fill="${k.dark ? k.mark : k.line}"/>${d ? `<path d="${d}" fill="${k.fill}"/>` : ''}</g>`;
}

// Animaux : grenouille, cheval, toucan, éléphant, tigresse, lion
const ZOO = {
  pawn: k => `${body(`M13.500 13.500a5.200 5.200 0 0 1 7 3.300h4a5.200 5.200 0 0 1 7-3.300 5.200 5.200 0 0 1 2.600 7C37 23 38.500 25.500 38.500 28.500c0 6.500-7 9.500-16 9.500s-16-3-16-9.500c0-3 1.500-5.500 4.400-8a5.200 5.200 0 0 1 2.600-7z`, k)}${eyes(k, [[14.800, 18.300], [30.200, 18.300]], 2.300)}${smile(k, 22.500, 28, 7)}${mark(ring(11.500, 28.500, 1.700) + ring(33.500, 28.500, 1.700), k, .8)}`,
  knight: (k, sh) => `${body(sh.fete.knight.s, k)}${lines('M29 11.500l4-1.500M32.500 17.500l4-.6M33.300 24l3.500.4M27 25l5 2M28 31l5 1', k.mark, 2.200)}${eyes(k, [[18, 14.500]], 2.200)}<circle cx="10.800" cy="20.500" r="1" fill="${k.dark ? '#fff' : k.line}"/>`,
  bishop: k => `${trim('M27 7.500c9-1.500 15 5 13.500 16-3.500-5-8-6.500-14.500-6z', k)}${body('M12 38c-1.500-9 .5-13 1.500-17C11 12 15.500 5 22 5c6 0 9.500 4 9.500 9.500 0 7-2.500 13-.5 23.500z', k)}${mark('M17 24c3 3 8 3 12 .5-.8 4-1 6-.6 9.500-4 1.500-8 1-10.800-.5-.8-3-.9-6-.6-9.500z', k, .75)}${eyes(k, [[23.500, 13.500]], 2.500)}`,
  rook: k => `${trim('M15 2.500h3.800v2.700h2V2.500h3.400v2.700h2V2.500H30v9H15z', k)}${body('M16 11h13c2 0 3.500 1 4.500 2.600 4-1.600 7.500 1 7.500 6.400 0 6-4 9.500-8.500 8.500-1 1.500-3 3-5 3.500V38h-10v-6c-2-.5-4-2-5-3.500C8 29.500 4 26 4 20c0-5.400 3.500-8 7.500-6.400C12.500 12 14 11 16 11z', k)}${eyes(k, [[17, 20.500], [28, 20.500]], 2.100)}${lines('M19.500 29.500h6M19.700 32.500h5.600M19.900 35.300h5.200', k.dark ? k.mark : k.line, 1.300)}`,
  queen: k => `${body('M9.500 15l5.500 2.500c4.500-2 10.500-2 15 0l5.500-2.500c1 3 1 6-.3 8.500 1.300 7.500-4.200 14.500-12.700 14.500S8.500 31 9.800 23.500C8.500 21 8.500 18 9.500 15z', k)}${mark('M10.500 25.500l5 1.200-5 1.300zM34.500 25.500l-5 1.200 5 1.300zM11.800 31l4.500-.3-3.200 2.800zM33.200 31l-4.500-.3 3.200 2.800z', k)}${eyes(k, [[17.800, 25], [27.200, 25]], 2.200)}<path d="M20.800 29.500h3.400l-1.700 2z" fill="${k.dark ? '#fff' : k.line}"/>${smile(k, 22.500, 32.800, 2.600)}${trim(TIARA, k)}`,
  king: k => `<path d="M22.500 11c3-1.500 6-1 7.500 1.500 3-.3 5.500 1.800 5.500 4.500 2.800 1 4 4 3 6.500 1.800 2.300 1 5.500-1.300 7-.2 3-2.700 5-5.700 4.800-2 2.500-5.500 3.500-9 2.700-3.500.8-7-.2-9-2.700-3 .2-5.500-1.800-5.700-4.800-2.300-1.500-3.100-4.700-1.300-7-1-2.500.2-5.500 3-6.500 0-2.700 2.500-4.800 5.500-4.500 1.500-2.500 4.500-3 7.500-1.500z" fill="${k.mark}" stroke="${k.line}" stroke-width="${k.sw}" stroke-linejoin="round"/><circle cx="22.500" cy="26" r="9.300" fill="${k.fill}" stroke="${k.line}" stroke-width="1.200"/>${eyes(k, [[18.800, 24.500], [26.200, 24.500]], 2)}<path d="M20.700 28.200h3.600l-1.800 2z" fill="${k.dark ? '#fff' : k.line}"/>${smile(k, 22.500, 31, 2.600)}${trim(CROWN, k)}`
};

// Habitants du récif : coquille, hippocampe, voilier, phare, méduse, baleine
const REEF = {
  pawn: k => `${body('M22.500 11.500c9.500 0 14.500 6.500 14.500 14 0 4.500-4 7-7.500 8l2 4.500h-18l2-4.500c-3.500-1-7.500-3.500-7.500-8 0-7.500 5-14 14.500-14z', k)}${lines('M22.500 15v17M16 17l3.800 15M29 17l-3.800 15M11 23.500l6 9M34 23.500l-6 9', k.mark, 1.600)}`,
  knight: k => `${body('M17 7.500l2.500-4 2 2.500 3.500-3 1 3.500c5 .7 9 5 9 11.500 0 3-.8 5-2 7l3 3-4.500 1c-1 2-1 4-1 5.500 0 3.500-3 5.500-6.500 5.500-4 0-6.500-2.800-6-6 .4-2.700 3.500-3.800 5.300-2.200-2 .2-2.600 2.700-.6 3 2.300.3 2.300-2.500 1-4.800-2.500-4-3.500-7-1.500-10.500-3 2.500-6.200 3-9 2.200l-5.500 1.800c-2 .3-2.800-2.200-1-3.200l6.300-3.300C13 13.500 14 10 17 7.500z', k)}${eyes(k, [[20, 12.200]], 2.100)}${lines('M29 14.500l3-.7M29.500 19l3 .2M27.500 23.300l3 1', k.mark, 1.800)}`,
  bishop: k => `${body('M21.500 3.500V28H8c6-6 11.500-14 13.500-24.500zM25 9c6.500 5 10 12 10.500 19H25z', k)}${mark('M21.500 13v5l-6.800 6.800c2.700-3.600 5-7.500 6.800-11.800zM25 16.500l8.300 6.300.8 3.500L25 20.500z', k)}${body('M5.500 30.500h34c-1 5-4 7.500-8 7.500h-18c-4 0-7-2.500-8-7.500z', k)}`,
  rook: k => `${body('M22.500 2.500l6 4.500v7h2v4h-1.800l2.300 16h3v4H11v-4h3l2.300-16h-1.800v-4h2V7z', k)}${mark('M16 21h13l.7 4.500H15.300zM14.600 30h15.800l.6 4H14z', k)}<path d="M19 8.500h7V14h-7z" fill="${k.dark ? k.mark : k.line}" opacity=".9"/>`,
  queen: k => `${body('M22.500 10.500c9 0 14.500 6 14.500 13 0 2-1.500 3-3.500 3 .5 4 2.500 8 .5 11.500-3.500-1.500-4.500-5-5-8.500-1 3.500 0 6.500-2.500 9h-8c-2.500-2.500-1.500-5.500-2.500-9-.5 3.500-1.500 7-5 8.500-2-3.500 0-7.500.5-11.500-2 0-3.500-1-3.500-3 0-7 5.500-13 14.500-13z', k)}${eyes(k, [[18, 21], [27, 21]], 2.200)}${smile(k, 22.500, 25, 2.200)}${lines('M20.500 31v5.500M24.500 31v5.500', k.mark, 1.600)}${trim(TIARA, k)}`,
  king: k => `${body('M22.500 13c10 0 17 5 17 13 0 7.500-6.500 12-17 12s-17-4.500-17-12c0-8 7-13 17-13z', k)}${mark('M9 30.500c4 3.500 23 3.500 27 0-2.200 3.800-7.200 5.800-13.500 5.800S11.200 34.300 9 30.500z', k, .85)}${eyes(k, [[15, 24.500], [30, 24.500]], 2.300)}${smile(k, 22.500, 27, 3)}${trim(CROWN, k)}`
};

// Conquête spatiale : soucoupe, cheval casqué, fusée, station, planète, astronaute
const ORBIT = {
  pawn: k => `<path d="M14 24a8.500 9 0 0 1 17 0z" fill="${k.mark}" stroke="${k.line}" stroke-width="${k.sw}"/>${body('M22.500 21.500c9.500 0 16 3 16 6.800S32 35.500 22.500 35.500 6.500 32 6.500 28.300s6.500-6.800 16-6.800z', k)}<g fill="${k.dark ? k.mark : k.line}"><circle cx="13.500" cy="28.700" r="1.700"/><circle cx="22.500" cy="30.300" r="1.700"/><circle cx="31.500" cy="28.700" r="1.700"/></g>`,
  knight: (k, sh) => `${body(sh.blocs.knight.s, k)}${mark('M18 33h17v5H18z', k)}${eyes(k, [[20, 17.500]], 2.300)}${lines('M29 14.500c2 2.500 2.800 5 2.800 9.500', k.mark, 2)}`,
  bishop: k => `${trim('M17.500 31h10l-1.700 5.500-1.800-1.700-1.500 3.700-1.500-3.700-1.800 1.700z', k)}${body('M22.500 2c6 5 8.500 11.500 8.200 19l5.300 5.500v7.500l-7-3.500H16L9 34v-7.500l5.300-5.500C14 13.500 16.500 7 22.500 2z', k)}<circle cx="22.500" cy="16" r="4" fill="${k.mark}" stroke="${k.line}" stroke-width="1.300"/>${lines('M18.500 26.500l8-4', k.dark ? '#fff' : k.line, 1.500)}`,
  rook: k => `${body('M9.500 5.500H16V10h3.500V5.500h6V10H29V5.500h6.500V16H31v12.500h4.500V38h-26v-9.500H14V16H9.500z', k)}<g fill="${k.mark}"><path d="M17.500 17.500h4v4h-4zM23.500 17.500h4v4h-4zM17.500 23.500h4v4h-4zM23.500 23.500h4v4h-4z"/><path d="M12.500 32h20v2.500h-20z"/></g>`,
  queen: k => `<circle cx="22.500" cy="25.500" r="12" fill="${k.fill}" stroke="${k.line}" stroke-width="${k.sw}"/>${mark('M13.500 20.500c5 2 11 2 16-.5l2.500 2.500c-6 3-14 3-19.800.5zM15 32c4 1.500 9 1.500 13 0l-2 2.700c-3 .9-6 .9-9 0z', k, .8)}${lines('M12.500 22C5 27 2.800 31 4.300 32.700c2.500 2.800 13-.4 22.500-7.200 9-6.500 14.800-13.500 12.700-16-1-1.200-4-.8-7.700 1', k.line, 4)}${lines('M12.500 22C5 27 2.800 31 4.300 32.700c2.500 2.800 13-.4 22.500-7.200 9-6.500 14.800-13.500 12.700-16-1-1.200-4-.8-7.700 1', k.mark, 1.800)}<g transform="translate(0 .8)">${trim(TIARA, k)}</g>`,
  king: k => `${body('M22.500 12.500c8.500 0 14 5.500 14 13 0 3-1 5.500-2.500 7.500l2 5H9l2-5c-1.500-2-2.500-4.500-2.500-7.500 0-7.500 5.500-13 14-13z', k)}<path d="M22.500 17.500c6 0 9.500 3 9.500 7.300S28.500 32 22.500 32 13 29.100 13 24.800s3.500-7.300 9.500-7.300z" fill="${k.dark ? k.mark : k.line}"/><path d="M16.500 23.500c.5-2 2-3 4.500-3.300" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>${mark('M13 34.800h19v1.600H13z', k)}${trim(CROWN, k)}`
};

// Bande dessinée : trait épais, ombre décalée et trame de points
function comic(type, k, shapes) {
  const { s, d } = shapes.blocs[type];
  return `<pattern id="t" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.500" cy="1.500" r=".85" fill="${k.mark}"/></pattern><clipPath id="c"><path d="${s}"/></clipPath><path d="${s}" transform="translate(2 1.500)" fill="${k.line}"/><path d="${s}" fill="${k.fill}"/><g clip-path="url(#c)"><path d="M26 0h19v45H20c7-12 8-30 6-45z" fill="url(#t)"/></g><path d="${s}" fill="none" stroke="${k.line}" stroke-width="2.400" stroke-linejoin="round"/>${d ? `<path d="${d}" fill="${k.mark}" stroke="${k.line}" stroke-width=".8"/>` : ''}`;
}
// Craie : bords irréguliers, hachures pour les blancs
function chalk(type, k, shapes) {
  const { s, d } = shapes.faience[type];
  return `<filter id="f" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.700"/></filter><path d="${s}" fill="${k.fill}" stroke="${k.fill}" stroke-width="1.500"/><g filter="url(#f)"><path d="${s}" fill="none" stroke="${k.line}" stroke-width="${k.dark ? 2.100 : 1.700}" stroke-linejoin="round"/>${d ? `<path d="${d}" fill="${k.mark}"/>` : ''}</g>`;
}

const SETS = { arcade: pixel, manoir: ghost, estampe: koma, palace: medal, jungle: (t, k, s) => ZOO[t](k, s), recif: (t, k, s) => REEF[t](k, s), orbite: (t, k, s) => ORBIT[t](k, s), bulles: comic, craie: chalk };
export const drawSet = (world, type, k, shapes) => SETS[world]?.(type, k, shapes);
