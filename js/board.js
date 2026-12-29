// Échiquier : rendu, animations, glisser-déposer / toucher, promotion, flèches, badges
import { burst, shake, still } from './fx.js?v=14';
const FILES = 'abcdefgh';
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const pieceCls = p => `pc piece ${NAMES[p.type]} ${p.color === 'w' ? 'white' : 'black'}`;

// Réglages d'affichage partagés avec la vue 3D
export const look = { coords: 'in', light3d: 1.15, contrast3d: 1, tilt: 58, skin: 'bois', hq: true, input: 'both', speed: 180 };

let count = 0;
export class Board {
  constructor(el, { onMove, coordsOut = false } = {}) {
    this.el = el; this.onMove = onMove || (() => {}); this.coordsOut = coordsOut;
    this.orientation = 'w'; this.pieces = new Map(); this.position = new Map();
    this.selected = null; this.dests = new Set(); this.interactive = null; this.legalFn = () => [];
    this.arrows = []; this.badge = null; this.hl = {};
    this.tip = `ah${++count}`;
    el.classList.add('board');
    el.innerHTML = `<div class="coords" aria-hidden="true"></div><div class="sqs"></div><div class="pcs"></div>
      <svg class="arrows" viewBox="0 0 8 8"><defs><marker id="${this.tip}" markerWidth="4" markerHeight="4" refX="2.05" refY="2" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L4,2 L0,4 z" fill="context-stroke"/></marker></defs><g></g></svg>
      <div class="badge-wrap hidden"><span class="badge"></span></div><div class="ghostpc hidden"></div>
      <div class="callout hidden"><span class="co-icon"></span><span class="co-text"></span></div><div class="promo hidden"></div>`;
    this.sqs = el.querySelector('.sqs'); this.pcs = el.querySelector('.pcs');
    this.svg = el.querySelector('.arrows g'); this.badgeEl = el.querySelector('.badge-wrap'); this.promoEl = el.querySelector('.promo');
    this.ghostEl = el.querySelector('.ghostpc'); this.coEl = el.querySelector('.callout'); this.ghost = null;
    // L'annonce s'affiche au-dessus du plateau, jamais sur les cases
    el.closest('.frame')?.append(this.coEl);
    this.buildSquares();
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => this.cancelDrag());
    el.addEventListener('contextmenu', e => e.preventDefault());
    // Clavier : flèches pour déplacer le curseur, Entrée/Espace pour prendre puis poser une pièce
    el.tabIndex = 0;
    el.setAttribute('role', 'application');
    el.setAttribute('aria-label', 'Échiquier. Flèches pour choisir une case, Entrée pour prendre ou poser une pièce.');
    el.addEventListener('keydown', e => this.key(e));
    el.addEventListener('blur', () => { this.cursor = null; this.applyHighlights(); });
  }

  xy(sq) { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return this.orientation === 'w' ? [f, 7 - r] : [7 - f, r]; }
  sqAt(x, y) {
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    const f = this.orientation === 'w' ? x : 7 - x, r = this.orientation === 'w' ? 7 - y : y;
    return FILES[f] + (r + 1);
  }
  // Vue réelle : le même échiquier, rendu en 3D
  async set3d(on) {
    this.want3d = on;
    if (!on) { this.v3?.dispose(); this.v3 = null; this.el.classList.remove('real'); this.el.closest('.frame')?.classList.remove('real-frame'); return; }
    if (this.v3 && this.v3.skin !== this.v3.skinNow()) { this.v3.dispose(); this.v3 = null; }
    if (this.v3) { this.applyHighlights(); return; }
    const { View3D } = await import('./view3d.js?v=14');
    if (!this.want3d || this.v3) return;
    this.el.classList.add('real'); this.el.closest('.frame')?.classList.add('real-frame');
    try { this.v3 = new View3D(this); } catch (e) { this.set3d(false); throw e; }
    this.v3.setView(this.topView); this.v3.orient(); this.v3.resize(); this.v3.sync(this.position); this.v3.highlight(); this.v3.arrows(); this.on3d?.();
  }
  // Remet chaque pièce sur sa case (coup refusé ou annulé)
  setView(top) { this.topView = top; this.v3?.setView(top); }
  // Pièce touchée, pièce jouée
  held(sq) { return this.touchMove && this.selected && this.dests.size && sq !== this.selected && !this.dests.has(sq); }
  resettle() { for (const [sq, el] of this.pieces) this.place(el, sq); this.v3?.settle(); this.deselect(); this.applyHighlights(); }
  setMarks(list) { this.marks = list || []; this.applyHighlights(); }

  sqFromEvent(e, men) {
    if (this.v3) return this.v3.pick(e, men);
    const r = this.el.getBoundingClientRect();
    return this.sqAt(Math.floor((e.clientX - r.left) / r.width * 8), Math.floor((e.clientY - r.top) / r.height * 8));
  }
  place(el, sq) { const [x, y] = this.xy(sq); el.style.translate = `${x * 100}% ${y * 100}%`; }

  // Coordonnées : 'in' dans les cases, 'out' dans le cadre, 'off'
  setCoords(mode) {
    this.coords = mode; const fr = this.el.closest('.frame'); if (fr) fr.dataset.co = mode;
    this.buildSquares(); this.applyHighlights(); this.v3?.showCoords(mode !== 'off'); this.v3?.resize();
  }
  buildSquares() {
    const coordsOut = this.coords ? this.coords !== 'in' : this.coordsOut;
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const sq = this.sqAt(x, y), light = (sq.charCodeAt(0) - 97 + +sq[1] - 1) % 2 === 1;
      const lab = coordsOut ? '' : `${x === 0 ? `<span class="rk">${sq[1]}</span>` : ''}${y === 7 ? `<span class="fl">${sq[0]}</span>` : ''}`;
      h += `<div class="sq ${light ? 'light' : 'dark'}" data-sq="${sq}">${lab}</div>`;
    }
    this.sqs.innerHTML = h;
    // Coordonnées gravées dans le cadre (hors des cases)
    const co = this.el.querySelector('.coords');
    if (coordsOut && this.coords !== 'off') {
      let c = '';
      for (let i = 0; i < 8; i++) {
        const f = this.orientation === 'w' ? FILES[i] : FILES[7 - i], r = this.orientation === 'w' ? 8 - i : i + 1;
        c += `<span class="cf" style="--i:${i}">${f}</span><span class="cr" style="--i:${i}">${r}</span>`;
      }
      co.innerHTML = c;
    } else co.innerHTML = '';
    this.sqEls = {};
    this.sqs.querySelectorAll('.sq').forEach(d => { this.sqEls[d.dataset.sq] = d; });
  }

  setOrientation(c) {
    this.endPromo?.();
    if (c === this.orientation) return;
    this.orientation = c; this.buildSquares();
    this.pcs.querySelectorAll('.pc').forEach(el => el.classList.add('snap'));
    for (const [sq, el] of this.pieces) this.place(el, sq);
    requestAnimationFrame(() => this.pcs.querySelectorAll('.snap').forEach(el => el.classList.remove('snap')));
    this.v3?.orient();
    this.applyHighlights(); this.drawArrows(); this.drawBadge(); this.drawGhost();
  }

  parseFen(fen) {
    const m = new Map(); const rows = fen.split(' ')[0].split('/');
    rows.forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { f += +ch; continue; }
        m.set(FILES[f] + (8 - i), { type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' });
        f++;
      }
    });
    return m;
  }

  // o: { move, reverse, lastMove, check }
  setPosition(fen, o = {}) {
    this.endPromo?.();
    const keep = this.keepSel && this.selected;
    const want = this.parseFen(fen);
    const m = o.move;
    let movedEl = null;
    if (m) {
      const from = o.reverse ? m.to : m.from, to = o.reverse ? m.from : m.to;
      const el = this.pieces.get(from);
      if (el) {
        if (!o.reverse) {
          const capSq = m.flags.includes('e') ? m.to[0] + m.from[1] : to;
          const cap = this.pieces.get(capSq);
          if (cap && cap !== el) { this.pieces.delete(capSq); cap.classList.add('captured'); setTimeout(() => cap.remove(), 260); }
        }
        this.pieces.delete(from);
        const old = this.pieces.get(to); if (old && old !== el) old.remove();
        this.pieces.set(to, el); this.place(el, to); movedEl = el;
        if (!o.reverse) {
          clearTimeout(el._land);
          el._land = setTimeout(() => { el.classList.add('land'); setTimeout(() => el.classList.remove('land'), 220); }, el.classList.contains('snap') ? 0 : 160);
        }
        if (m.flags.includes('k') || m.flags.includes('q')) {
          const r = m.from[1], k = m.flags.includes('k');
          let rf = (k ? 'h' : 'a') + r, rt = (k ? 'f' : 'd') + r;
          if (o.reverse) [rf, rt] = [rt, rf];
          const rel = this.pieces.get(rf);
          if (rel) { this.pieces.delete(rf); this.pieces.set(rt, rel); this.place(rel, rt); }
        }
      }
    }
    for (const [sq, el] of this.pieces) {
      const w = want.get(sq);
      if (!w) { el.remove(); this.pieces.delete(sq); }
      else if (el.dataset.p !== w.color + w.type) { el.className = pieceCls(w); el.dataset.p = w.color + w.type; }
    }
    for (const [sq, w] of want) {
      if (this.pieces.has(sq)) continue;
      const el = document.createElement('div');
      el.className = pieceCls(w); el.dataset.p = w.color + w.type;
      this.place(el, sq); this.pcs.appendChild(el); this.pieces.set(sq, el);
    }
    this.position = want;
    this.v3?.sync(want, o);
    if (!o.ghost) this.pcs.querySelectorAll('.pc.ghost').forEach(e => e.classList.remove('ghost'));
    else if (movedEl) movedEl.classList.add('ghost');
    this.el.classList.toggle('scenario', !!o.ghost);
    this.hl = { danger: o.danger || null, last: o.lastMove ? [o.lastMove.from, o.lastMove.to] : [], check: o.check || null };
    this.deselect(); this.keep = keep;
    this.applyHighlights();
    if (m && !o.reverse && !o.ghost) this.effects(m, o);
  }
  // Centre d'une case à l'écran, en 2D comme en 3D
  center(sq) {
    const r = this.el.getBoundingClientRect(), [x, y] = this.v3 ? this.v3.project(sq) : this.xy(sq).map(v => v + .5);
    return [r.left + x * r.width / 8, r.top + y * r.height / 8];
  }
  effects(m, o) {
    const cl = document.body.classList; if (cl.contains('irl') || still() || !this.el.offsetWidth) return;
    if (!cl.contains('no-trail') && !this.v3 && look.speed) this.trail(m);
    clearTimeout(this._fx);
    this._fx = setTimeout(() => {
      if (!this.el.isConnected || !this.el.offsetWidth) return;
      const at = this.center(m.to), big = 'qr'.includes(m.captured || '-');
      const mine = !this.cheer || m.color === this.cheer;
      if (m.promotion && mine) burst(...at, 34, 1.5);
      else if (m.captured) { if (mine) burst(...at, big ? 26 : 13, big ? 1.3 : .9); if (big) shake(this.el.closest('.frame')); }
      else if (/[kq]/.test(m.flags || '')) burst(...at, 14, .8);
      if (o.check && !cl.contains('no-ring')) this.wave(o.check);
    }, look.speed * .8);
  }
  wave(sq) {
    const r = document.createElement('i'), [x, y] = this.center(sq); r.className = 'wave'; r.style.cssText = `left:${x}px;top:${y}px;--w:${this.el.offsetWidth / 8}px`;
    document.body.appendChild(r); setTimeout(() => r.remove(), 900);
  }
  trail(m) {
    const [x1, y1] = this.xy(m.from), [x2, y2] = this.xy(m.to), t = document.createElement('i'); t.className = 'trail';
    t.style.cssText = `left:${(x1 + .5) * 12.5}%;top:${(y1 + .5) * 12.5}%;width:${Math.hypot(x2 - x1, y2 - y1) * 12.5}%;rotate:${Math.atan2(y2 - y1, x2 - x1)}rad`;
    this.sqs.after(t); setTimeout(() => t.remove(), 460);
  }

  // Coups d'avance en attente, dans l'ordre
  setPre(list) { this.pre = list?.length ? list : null; this.applyHighlights(); }

  applyHighlights() {
    for (const d of Object.values(this.sqEls)) d.classList.remove('last', 'check', 'danger', 'sel', 'dest', 'cap', 'kbd', 'mk-bad', 'mk-good', 'pre');
    for (const d of this.sqs.querySelectorAll('[data-pn]')) delete d.dataset.pn;
    (this.pre || []).forEach((m, i, l) => { for (const s of [m.from, m.to]) this.sqEls[s]?.classList.add('pre'); if (l.length > 1 && this.sqEls[m.to]) this.sqEls[m.to].dataset.pn = i + 1; });
    this.pcs.querySelector('.held')?.classList.remove('held'); if (this.selected) this.pieces.get(this.selected)?.classList.add('held');
    for (const k of this.marks || []) this.sqEls[k.sq]?.classList.add(`mk-${k.kind}`);
    (this.hl.last || []).forEach(s => this.sqEls[s]?.classList.add('last'));
    if (this.hl.check) this.sqEls[this.hl.check]?.classList.add('check');
    if (this.hl.danger) this.sqEls[this.hl.danger]?.classList.add('danger');
    if (this.cursor) this.sqEls[this.cursor]?.classList.add('kbd');
    if (this.selected) {
      this.sqEls[this.selected].classList.add('sel');
      if (!this.hideDests) for (const s of this.dests) this.sqEls[s].classList.add('dest', ...(this.position.has(s) ? ['cap'] : []));
    }
    this.v3?.highlight();
  }

  setInteractive(color, legalFn) {
    this.interactive = color; if (legalFn) this.legalFn = legalFn;
    if (!color) { this.deselect(); this.applyHighlights(); }
    this.el.classList.toggle('active', !!color); this.el.classList.toggle('pre-mode', !!this.preMode);
    // Une pièce déjà en main le reste quand l'adversaire joue
    const k = this.keep; this.keep = null;
    if (color && k && this.position.get(k)?.color === color) this.select(k);
  }

  select(sq) {
    this.selected = sq;
    this.dests = new Set(this.legalFn(sq).map(m => m.to));
    this.applyHighlights();
  }
  deselect() { this.selected = null; this.dests = new Set(); }

  key(e) {
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (!this.interactive && !dirs[e.key]) return;
    if (dirs[e.key]) {
      e.preventDefault(); e.stopPropagation();
      const [x, y] = this.cursor ? this.xy(this.cursor) : [3, 6];
      const [dx, dy] = dirs[e.key];
      this.cursor = this.sqAt(Math.max(0, Math.min(7, x + dx)), Math.max(0, Math.min(7, y + dy)));
      this.applyHighlights();
    } else if ((e.key === 'Enter' || e.key === ' ') && this.cursor) {
      e.preventDefault(); e.stopPropagation();
      const sq = this.cursor, p = this.position.get(sq);
      if (this.selected && this.dests.has(sq)) this.tryMove(this.selected, sq);
      else if (this.held(sq)) this.onHeld?.(this.selected);
      else if (p && p.color === this.interactive) this.select(sq);
      else { this.deselect(); this.applyHighlights(); }
    } else if (e.key === 'Escape' && this.pre) this.onPreClear?.();
    else if (e.key === 'Escape' && this.selected && !this.sticky && !this.touchMove) { this.deselect(); this.applyHighlights(); }
  }

  down(e) {
    if (this.pre && (e.button > 0 || this.preSingle)) this.onPreClear?.();
    if (e.button > 0 && this.selected && !this.preMode && !this.sticky && !this.touchMove) { this.deselect(); this.applyHighlights(); }
    if (e.button > 0 || !this.promoEl.classList.contains('hidden')) return;
    if (this.v3?.hitClock(e)) { this.onClock?.(); return; }
    const sq = this.sqFromEvent(e);
    if (sq && this.onTap) { e.preventDefault(); this.onTap(sq); return; }
    if (!sq) { if (this.v3) { this.orbit = [e.clientX, e.clientY]; try { this.el.setPointerCapture(e.pointerId); } catch {} } return; }
    if (this.selected && this.dests.has(sq)) { e.preventDefault(); this.tryMove(this.selected, sq); return; }
    if (this.interactive && (this.held(sq) || (this.sticky && this.selected && sq !== this.selected))) { this.onHeld?.(this.selected); return; }
    const p = this.position.get(sq);
    if (this.interactive && p && p.color === this.interactive) {
      const was = this.selected === sq;
      this.select(sq);
      this.drag = { sq, el: this.pieces.get(sq), was, x: e.clientX, y: e.clientY, moved: false };
      try { this.el.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    } else {
      if (this.selected && !this.preMode) this.onIllegal?.(this.selected, sq);
      if (this.pre && !this.selected) this.onPreClear?.();
      this.deselect(); this.applyHighlights();
      if (this.v3) { this.orbit = [e.clientX, e.clientY]; try { this.el.setPointerCapture(e.pointerId); } catch {} }
    }
  }
  move(e) {
    if (this.orbit) { this.v3?.orbit(e.clientX - this.orbit[0], e.clientY - this.orbit[1]); this.orbit = [e.clientX, e.clientY]; return; }
    const d = this.drag; if (!d || !d.el || look.input === 'tap') return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
    d.moved = true;
    if (this.v3) { this.v3.drag(d.sq, e); return; }
    const r = this.el.getBoundingClientRect(), s = r.width / 8;
    d.el.classList.add('dragging');
    d.el.style.translate = `${e.clientX - r.left - s / 2}px ${e.clientY - r.top - s / 2}px`;
  }
  up(e) {
    this.orbit = null;
    const d = this.drag; if (!d) return;
    this.drag = null;
    if (d.el) d.el.classList.remove('dragging');
    const sq = this.sqFromEvent(e, false);
    if (d.moved) {
      if (sq && sq !== d.sq && this.dests.has(sq)) {
        d.el.classList.add('snap'); this.place(d.el, sq);
        this.tryMove(d.sq, sq);
        requestAnimationFrame(() => requestAnimationFrame(() => d.el.classList.remove('snap')));
      } else {
        this.place(d.el, d.sq); this.v3?.settle();
        if (this.sticky || (this.touchMove && this.dests.size)) { if (sq !== d.sq) this.onHeld?.(d.sq); }
        else if (sq !== d.sq) { if (sq && !this.preMode) this.onIllegal?.(d.sq, sq); this.deselect(); this.applyHighlights(); }
      }
    } else if (look.input === 'drag' && !this.touchMove && !this.sticky) { this.deselect(); this.applyHighlights(); }
    else if (d.was && this.sticky) this.onHeld?.(d.sq);
    else if (d.was && !(this.touchMove && this.dests.size)) { this.deselect(); this.applyHighlights(); }
  }
  cancelDrag() { this.orbit = null; this.v3?.settle(); const d = this.drag; this.drag = null; if (d && d.el) { d.el.classList.remove('dragging'); this.place(d.el, d.sq); } }

  tryMove(from, to) {
    const ms = this.legalFn(from).filter(m => m.to === to);
    if (!ms.length) return;
    if (ms[0].promotion && this.autoQueen) this.onMove({ from, to, promotion: 'q' });
    else if (ms[0].promotion) {
      this.askPromo(ms[0].color, to).then(p => {
        if (p) this.onMove({ from, to, promotion: p });
        else { const el = this.pieces.get(from); if (el) this.place(el, from); this.v3?.settle(); this.deselect(); this.applyHighlights(); }
      });
    } else this.onMove({ from, to });
  }

  askPromo(color, to) {
    return new Promise(res => {
      const c = color === 'w' ? 'white' : 'black';
      this.promoEl.innerHTML = ['q', 'n', 'r', 'b'].map(t => `<button class="piece ${NAMES[t]} ${c}" data-p="${t}" aria-label="${{ q: 'Dame', n: 'Cavalier', r: 'Tour', b: 'Fou' }[t]}"></button>`).join('');
      // Le choix s'ouvre sur la colonne du pion, dame sous le doigt
      const [x, y] = this.xy(to); this.promoEl.classList.toggle('col', !this.v3); this.promoEl.style.setProperty('--px', x);
      this.promoEl.querySelectorAll('button').forEach((b, i) => b.style.setProperty('--py', y < 4 ? i : 7 - i));
      this.promoEl.classList.remove('hidden');
      const done = v => { this.promoEl.classList.add('hidden'); this.promoEl.onpointerdown = this.promoEl.onkeydown = this.endPromo = null; this.el.focus({ preventScroll: true }); res(v); };
      this.endPromo = () => done(null);
      this.promoEl.onkeydown = e => {
        const l = [...this.promoEl.children], i = l.indexOf(document.activeElement), k = e.key;
        if (k === 'Escape') done(null); else if (k === 'Enter' || k === ' ') done(document.activeElement.dataset.p || 'q');
        else if (/^Arrow|^Tab$/.test(k)) l[(i + (/Up|Left/.test(k) || e.shiftKey ? 3 : 1)) % 4].focus(); else return;
        e.preventDefault(); e.stopPropagation();
      };
      this.promoEl.firstChild.focus({ preventScroll: true });
      this.promoEl.onpointerdown = e => { e.stopPropagation(); e.preventDefault(); done(e.target.dataset?.p || null); };
    });
  }

  flash(sq, cls, ms = 1000) {
    const d = this.sqEls[sq]; if (!d) return;
    this.v3?.flash(sq, cls, ms);
    d.classList.add(cls); setTimeout(() => d.classList.remove(cls), ms);
  }

  setArrows(list) { this.arrows = list || []; this.drawArrows(); }
  drawArrows() {
    this.v3?.arrows();
    this.svg.innerHTML = this.arrows.map(a => {
      const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to);
      const cx1 = x1 + .5, cy1 = y1 + .5, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const cx2 = x2 + .5 - dx / L * .35, cy2 = y2 + .5 - dy / L * .35;
      return `<line x1="${cx1}" y1="${cy1}" x2="${cx2}" y2="${cy2}" style="stroke:${a.color}" stroke-width=".17" stroke-linecap="round" marker-end="url(#${this.tip})" opacity=".85"/>`;
    }).join('');
  }

  // Pièce fantôme : copie translucide de la pièce de `from` posée sur `to`
  setGhost(g) { this.ghost = g; this.drawGhost(); }
  drawGhost() {
    const g = this.ghost, p = g && (g.piece || this.position.get(g.from));
    this.ghostEl.classList.toggle('hidden', !p);
    if (!p) return;
    this.ghostEl.className = `ghostpc pc piece ${NAMES[g.promotion || p.type]} ${p.color === 'w' ? 'white' : 'black'}`;
    this.place(this.ghostEl, g.to);
  }

  // Annonce animée au centre de l'échiquier
  callout(text, piece = '') {
    const c = this.coEl;
    c.querySelector('.co-icon').className = 'co-icon' + (NAMES[piece] ? ` piece ${NAMES[piece]} white` : '');
    c.querySelector('.co-text').textContent = text;
    c.classList.remove('hidden', 'show'); void c.offsetWidth; c.classList.add('show');
    clearTimeout(this._co); this._co = setTimeout(() => c.classList.add('hidden'), 1600);
  }

  setBadge(b) { this.badge = b; this.drawBadge(); }
  drawBadge() {
    const b = this.badge;
    this.badgeEl.classList.toggle('hidden', !b);
    if (!b) return;
    if (this.v3) { const [x, y] = this.v3.project(b.sq); this.badgeEl.style.translate = `${(x - .8) * 100}% ${(y - .3) * 100}%`; } else this.place(this.badgeEl, b.sq);
    const s = this.badgeEl.firstChild;
    s.innerHTML = b.html; s.className = `badge ${b.cls || ''}`; s.style.background = b.color || '';
  }
}
