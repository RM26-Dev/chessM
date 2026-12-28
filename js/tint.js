// Couleur personnelle étendue à toute l'interface, et au plateau si demandé
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const gam = v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
export function toLch(hex) {
  const [r, g, b] = hex2rgb(hex).map(lin);
  const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b);
  const a = 1.978 * l - 2.4286 * m + .4506 * s, q = .0259 * l + .7828 * m - .8087 * s;
  return [.2105 * l + .7936 * m - .0041 * s, Math.hypot(a, q), Math.atan2(q, a)];
}
export function hex(L, C, H) {
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l = (L + .3963 * a + .2158 * b) ** 3, m = (L - .1056 * a - .0639 * b) ** 3, s = (L - .0895 * a - 1.2915 * b) ** 3;
  const ch = [4.0767 * l - 3.3077 * m + .231 * s, -1.2685 * l + 2.6098 * m - .3413 * s, -.0042 * l - .7034 * m + 1.7076 * s];
  // Hors du spectre affichable : on réduit la saturation sans changer la teinte
  if (C > .004 && ch.some(v => v < -.002 || v > 1.002)) return hex(L, C * .94, H);
  return '#' + ch.map(v => gam(v).toString(16).padStart(2, '0')).join('');
}
export const ink = h => { const [r, g, b] = hex2rgb(h).map(lin); return .2126 * r + .7152 * g + .0722 * b > .22 ? '#17111f' : '#ffffff'; };

const KEYS = ['--acc', '--acc-ink', '--acc-txt', '--bg', '--on-bg', '--on-bg-2', '--bar', '--bar-2', '--on-bar', '--panel', '--panel-2', '--panel-3', '--well', '--txt', '--txt-2', '--hair', '--off', '--sel', '--on-sel', '--frame', '--pop', '--focus', '--light', '--dark', '--last', '--coord', '--tile'];
// Encres des pièces assorties à la couleur choisie
export function pieceInk(color) {
  const [, C0, H] = toLch(color), C = Math.min(C0, .24);
  return { dark: hex(.29, Math.min(C * .7, .13), H), mid: hex(.62, C, H), soft: hex(.84, Math.min(C * .75, .15), H), pop: hex(.7, Math.max(.13, Math.min(C, .2)), H + 2.6) };
}
// scope : 'btn' boutons, 'ui' interface, 'all' interface et plateau
export function applyTint(color, scope, tone) {
  const st = document.documentElement.style; KEYS.forEach(k => st.removeProperty(k));
  if (color === 'auto') return;
  const [L, C0, H] = toLch(color), C = Math.min(C0, .24), c = (l, k = 1, max = .2) => hex(l, Math.min(C * k, max), H), v = {};
  Object.assign(v, { '--acc': color, '--acc-ink': ink(color) });
  if (scope !== 'btn') {
    const dark = tone === 'sombre';
    Object.assign(v, dark ? {
      '--bg': c(.2, .5, .08), '--on-bg': c(.96, .1), '--on-bg-2': c(.82, .25, .06), '--bar': c(.15, .5, .07), '--bar-2': c(.3, .6, .11), '--on-bar': '#ffffff',
      '--panel': c(.27, .5, .09), '--panel-2': c(.33, .55, .1), '--panel-3': c(.41, .6, .12), '--well': c(.2, .5, .08), '--txt': c(.97, .08), '--txt-2': c(.84, .2, .05), '--hair': c(.4, .5, .1), '--off': c(.55, .5, .1),
      '--acc-txt': c(.82, .8, .16), '--sel': c(.9, .4, .09), '--on-sel': c(.2, .5, .08), '--frame': c(.17, .5, .08), '--coord': c(.9, .3)
    } : {
      '--bg': tone === 'vif' ? c(.45, .95) : c(.91, .3, .055), '--on-bg': tone === 'vif' ? '#ffffff' : c(.28, .6, .1), '--on-bg-2': tone === 'vif' ? c(.93, .25, .045) : c(.4, .5, .09), '--bar': c(.33, .9, .17), '--bar-2': c(.42, .9, .18), '--on-bar': '#ffffff',
      '--panel': '#ffffff', '--panel-2': c(.96, .14, .022), '--panel-3': c(.9, .3, .05), '--well': c(.955, .15, .025), '--txt': c(.25, .4, .07), '--txt-2': c(.45, .35, .06), '--hair': c(.91, .2, .03), '--off': c(.62, .3, .06),
      '--acc-txt': c(.42, .9, .18), '--sel': c(.32, .8, .15), '--on-sel': '#ffffff', '--frame': c(.27, .7, .12), '--coord': '#ffffff'
    });
    v['--pop'] = hex(.68, Math.max(.13, Math.min(C, .19)), H + 2.6); v['--focus'] = hex(.62, .19, H + 3.1);
    const tile = getComputedStyle(document.documentElement).getPropertyValue('--tile');
    if (tile) v['--tile'] = tile.replaceAll('%2317508f', encodeURIComponent(v['--frame'])).replaceAll('%238cc3da', encodeURIComponent(c(.78, .6, .11))).replaceAll('%23f5b32b', encodeURIComponent(color));
  }
  if (scope === 'all' && document.documentElement.dataset.world === 'neon') Object.assign(v, { '--light': c(.5, .5, .1), '--dark': c(.32, .55, .1), '--last': hex(.6, .12, H + 2.6) });
  else if (scope === 'all') Object.assign(v, { '--light': c(.95, .18, .03), '--dark': c(tone === 'sombre' ? .56 : .66, .62, .115), '--last': hex(.86, .16, Math.abs(H - 1.8) < .7 ? 2.5 : 1.75) });
  for (const k in v) st.setProperty(k, v[k]);
}
