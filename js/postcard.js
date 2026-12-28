// Carte postale : le moment fort de la partie en image, aux couleurs de l'univers choisi
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

function loadPieces() {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-999px'; document.body.appendChild(box);
  const jobs = ['w', 'b'].flatMap(c => Object.keys(NAMES).map(t => {
    const i = document.createElement('i'); i.className = `piece ${NAMES[t]} ${c === 'w' ? 'white' : 'black'}`; box.appendChild(i);
    const url = getComputedStyle(i).backgroundImage.replace(/^url\(["']?|["']?\)$/g, '').replace(/\\(.)/g, '$1');
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res([c + t, im]); im.onerror = rej; im.src = url; });
  }));
  return Promise.all(jobs).then(l => Object.fromEntries(l)).finally(() => box.remove());
}

function wrap(x, text, width) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) {
    const t = cur ? `${cur} ${w}` : w;
    if (x.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  return [...lines, cur];
}

// o : { fen, flip, from, to, title, text, foot }
export async function postcard(o) {
  const css = getComputedStyle(document.body), v = n => css.getPropertyValue(n).trim();
  const disp = v('--disp'), weight = v('--disp-w');
  await Promise.all([document.fonts.load(`${weight} 60px ${disp}`), document.fonts.load('600 34px Figtree')]);
  const imgs = await loadPieces(), W = 1080, H = 1350, B = 840, X = 120, Y = 330, s = B / 8;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.fillStyle = v('--bg'); x.fillRect(0, 0, W, H);
  x.fillStyle = v('--bar'); x.fillRect(0, 0, W, 96);
  x.fillStyle = v('--on-bar'); x.font = `${weight} 44px ${disp}`; x.textBaseline = 'middle'; x.fillText('ChessM', X - 36, 50);
  x.fillStyle = v('--on-bg'); x.textBaseline = 'alphabetic';
  let size = 76; do { x.font = `${weight} ${size}px ${disp}`; size -= 4; } while (x.measureText(o.title).width > W - 168 && size > 36);
  x.fillText(o.title, 84, 196);
  x.font = '500 32px Figtree'; wrap(x, o.text, W - 168).slice(0, 2).forEach((l, i) => x.fillText(l, 84, 246 + i * 40));
  x.fillStyle = v('--frame'); x.fillRect(X - 36, Y - 24, B + 72, B + 72);
  const at = sq => { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return o.flip ? [7 - f, r] : [f, 7 - r]; };
  for (let i = 0; i < 64; i++) { x.fillStyle = v((i + (i >> 3)) % 2 ? '--dark' : '--light'); x.fillRect(X + (i % 8) * s, Y + (i >> 3) * s, s, s); }
  x.globalAlpha = .55; x.fillStyle = v('--last');
  for (const q of [o.from, o.to]) { const [a, b] = at(q); x.fillRect(X + a * s, Y + b * s, s, s); }
  x.globalAlpha = 1;
  x.fillStyle = v('--coord'); x.font = '700 22px Figtree'; x.textAlign = 'center';
  for (let i = 0; i < 8; i++) { x.fillText('abcdefgh'[o.flip ? 7 - i : i], X + (i + .5) * s, Y + B + 32); x.fillText(o.flip ? i + 1 : 8 - i, X - 18, Y + (i + .5) * s + 8); }
  o.fen.split(' ')[0].split('/').forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += +ch; continue; }
      const c = ch === ch.toUpperCase() ? 'w' : 'b', [a, b] = at('abcdefgh'[f] + (8 - r));
      x.drawImage(imgs[c + ch.toLowerCase()], X + a * s, Y + b * s, s, s); f++;
    }
  });
  x.textAlign = 'left'; x.fillStyle = v('--on-bg'); x.font = '600 32px Figtree'; x.fillText(o.foot, 84, 1286);
  return new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('image'))), 'image/png'));
}

export async function sharePostcard(o) {
  const blob = await postcard(o), file = new File([blob], 'chessm-ma-partie.png', { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return 'saved';
}
