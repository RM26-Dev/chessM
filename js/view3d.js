// Vue réelle : plateau en bois et pièces tournées, vus depuis la chaise du joueur
import * as T from '../lib/three.module.min.js';

const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
const FILES = 'abcdefgh';

// Profils [rayon, hauteur] des pièces tournées, une case mesure 1
const base = [[0, 0], [.37, 0], [.385, .04], [.38, .1], [.33, .13], [.34, .17], [.3, .21]];
const PROFILE = {
  p: [...base, [.2, .27], [.145, .4], [.125, .56], [.21, .6], [.21, .635], [.13, .66], [.18, .72], [.2, .8], [.18, .89], [.11, .96], [0, .985]],
  r: [...base, [.24, .27], [.205, .42], [.195, .7], [.24, .76], [.275, .79], [.285, 1.02], [.2, 1.02], [.2, .94], [0, .94]],
  b: [...base, [.22, .28], [.15, .46], [.12, .8], [.22, .84], [.22, .88], [.14, .91], [.19, 1.0], [.2, 1.1], [.15, 1.24], [.06, 1.34], [.075, 1.38], [.05, 1.43], [0, 1.445]],
  q: [...base, [.25, .28], [.165, .5], [.13, .96], [.25, 1.0], [.25, 1.045], [.16, 1.08], [.2, 1.25], [.27, 1.42], [.235, 1.42], [.17, 1.38], [.08, 1.45], [.075, 1.52], [0, 1.56]],
  k: [...base, [.26, .28], [.175, .52], [.14, 1.05], [.26, 1.09], [.26, 1.14], [.17, 1.17], [.21, 1.36], [.25, 1.5], [.2, 1.55], [.08, 1.6], [0, 1.61]],
  n: [...base, [.27, .25], [.26, .3], [0, .3]]
};
const HORSE = [[-.24, .28], [-.2, .42], [-.05, .62], [-.03, .74], [-.14, .72], [-.25, .66], [-.33, .7], [-.35, .79], [-.29, .88], [-.16, 1.02], [-.1, 1.13], [-.06, 1.27], [.02, 1.15], [.14, 1.08], [.24, .92], [.28, .7], [.26, .45], [.25, .28]];

function wood(a, b, seed, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  x.strokeStyle = b;
  for (let i = 0; i < 90; i++) {
    const y = rnd() * 256, k = rnd() * 6; x.globalAlpha = .06 + rnd() * .16; x.lineWidth = .6 + rnd() * 2.4;
    x.beginPath(); for (let u = 0; u <= 256; u += 16) x.lineTo(u, y + Math.sin(u / 40 + i) * k); x.stroke();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return t;
}

let shared = null;
function assets() {
  if (shared) return shared;
  const geo = {};
  for (const k in PROFILE) geo[k] = [new T.LatheGeometry(PROFILE[k].map(p => new T.Vector2(...p)), 40)];
  const sh = new T.Shape(new T.CatmullRomCurve3(HORSE.map(p => new T.Vector3(...p, 0)), false, 'centripetal').getPoints(90).map(p => new T.Vector2(p.x, p.y)));
  const head = new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelThickness: .1, bevelSize: .06, bevelSegments: 8, curveSegments: 8 });
  head.translate(0, 0, -.1); head.rotateY(-Math.PI / 2); geo.n.push(head);
  const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  geo.k.push(box(.07, .26, .07, 0, 1.71, 0), box(.19, .07, .07, 0, 1.73, 0));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; geo.r.push(box(.13, .11, .08, 0, 1.06, .24).rotateY(a)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; geo.q.push(new T.SphereGeometry(.042, 12, 8).translate(Math.cos(a) * .25, 1.435, Math.sin(a) * .25)); }
  const mat = {
    w: new T.MeshPhysicalMaterial({ map: wood('#e9c892', '#a8743c', 11), roughness: .42, clearcoat: .45, clearcoatRoughness: .3 }),
    b: new T.MeshPhysicalMaterial({ map: wood('#4a2b20', '#160a07', 23), roughness: .36, clearcoat: .55, clearcoatRoughness: .25 })
  };
  return (shared = { geo, mat, light: [3, 5, 9].map(s => wood('#ecd2a4', '#b98a50', s * 91)), dark: [2, 7, 8].map(s => wood('#8a5533', '#432211', s * 77)), rim: wood('#5a3421', '#25110a', 41, 1) });
}

export class View3D {
  constructor(board) {
    this.b = board; this.map = new Map(); this.anims = new Set(); this.az = 0; this.el = 1.02;
    const cv = this.cv = document.createElement('canvas'); cv.className = 'c3d'; board.el.prepend(cv);
    this.gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFSoftShadowMap;
    this.gl.toneMapping = T.ACESFilmicToneMapping; this.gl.toneMappingExposure = 1.12;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(33, 1, .1, 60);
    this.ray = new T.Raycaster(); this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.build();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); board.set3d(false); board.onLost3d?.(); });
  }
  build() {
    const A = this.A = assets(), S = this.scene;
    // Éclairage doux de pièce : quelques panneaux lumineux servent de reflets
    const env = new T.Scene(); env.background = new T.Color('#5d564e');
    for (const [x, y, z, w, h, k] of [[0, 9, 0, 9, 9, 5], [-9, 4, 2, 5, 6, 3], [8, 5, -5, 5, 5, 2]]) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * .95, k * .86), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    }
    const pm = new T.PMREMGenerator(this.gl); S.environment = pm.fromScene(env, .03).texture; S.environmentIntensity = .55; pm.dispose();
    const sun = new T.DirectionalLight('#fff1da', 2.3); sun.position.set(-5, 10, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; S.add(sun);
    this.root = new T.Group(); S.add(this.root);
    const rim = new T.Mesh(new T.BoxGeometry(9.1, .42, 9.1), new T.MeshPhysicalMaterial({ map: A.rim, roughness: .45, clearcoat: .4 })); rim.position.y = -.225; rim.receiveShadow = rim.castShadow = true; this.root.add(rim);
    const tile = new T.BoxGeometry(1, .04, 1), mats = [A.light, A.dark].map(l => l.map(map => new T.MeshPhysicalMaterial({ map, roughness: .5, clearcoat: .3, clearcoatRoughness: .35 })));
    for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) {
      const m = new T.Mesh(tile, mats[(f + r) % 2 ? 0 : 1][(f * 5 + r * 3) % 3]); m.position.set(f - 3.5, -.02, 3.5 - r); m.receiveShadow = true; this.root.add(m);
    }
    const table = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .34 })); table.position.y = -.44; table.receiveShadow = true; S.add(table);
    this.coords = new T.Group(); this.root.add(this.coords);
    this.over = new T.Group(); this.root.add(this.over); this.arrowG = new T.Group(); this.root.add(this.arrowG); this.men = new T.Group(); this.root.add(this.men);
  }
  label(t) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#f1dcb4'; x.font = '700 46px Figtree, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 32, 34);
    const m = new T.Mesh(new T.PlaneGeometry(.4, .4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true })); m.position.y = -.012;
    return m;
  }
  orient() {
    const flip = this.b.orientation === 'b'; this.flip = flip;
    this.coords.children.slice().forEach(m => { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); this.coords.remove(m); });
    for (let i = 0; i < 8; i++) {
      const s = flip ? -1 : 1, a = this.label(FILES[i]), r = this.label(String(i + 1));
      a.position.x = i - 3.5; a.position.z = 4.27 * s; r.position.x = -4.27 * s; r.position.z = 3.5 - i;
      if (flip) { a.rotation.y = r.rotation.y = Math.PI; } this.coords.add(a, r);
    }
    this.camera();
  }
  camera() {
    const d = 18.4 + 4.5 * Math.abs(Math.sin(this.az)), a = this.az + (this.flip ? Math.PI : 0), e = this.el, look = new T.Vector3(0, .15, 0);
    this.cam.position.set(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d);
    this.cam.lookAt(look); this.cam.updateMatrixWorld(); this.b.drawBadge(); this.draw();
  }
  resize() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.b.drawBadge(); this.draw();
  }
  pos(sq) { return [sq.charCodeAt(0) - 100.5, 4.5 - +sq[1]]; }
  piece(p, sq) {
    const g = new T.Group(); for (const geo of this.A.geo[p.type]) { const m = new T.Mesh(geo, this.A.mat[p.color]); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (p.type === 'n') g.rotation.y = p.color === 'w' ? -Math.PI / 5 : Math.PI - Math.PI / 5;
    const [x, z] = this.pos(sq); g.position.set(x, 0, z); g.userData = { k: p.color + p.type, sq }; g.scale.y = .86; this.men.add(g);
    return g;
  }
  slide(g, sq, hop) {
    const [x, z] = this.pos(sq), a = g.position.clone(), t0 = performance.now(); g.userData.sq = sq;
    if (document.body.classList.contains('no-anim') || matchMedia('(prefers-reduced-motion: reduce)').matches) { g.position.set(x, 0, z); return; }
    const an = { g, step: t => { const k = Math.min(1, (t - t0) / 340), e = 1 - (1 - k) ** 3; g.position.set(a.x + (x - a.x) * e, a.y * (1 - e) + Math.sin(k * Math.PI) * hop, a.z + (z - a.z) * e); return k < 1; } };
    for (const o of this.anims) if (o.g === g) this.anims.delete(o); this.anims.add(an); this.loop();
  }
  sync(want, o = {}) {
    const m = o.move;
    if (m) {
      const from = o.reverse ? m.to : m.from, to = o.reverse ? m.from : m.to, g = this.map.get(from);
      if (g) {
        if (!o.reverse) { const c = m.flags?.includes('e') ? m.to[0] + m.from[1] : to, v = this.map.get(c); if (v && v !== g) { this.men.remove(v); this.map.delete(c); } }
        this.map.delete(from); const old = this.map.get(to); if (old && old !== g) this.men.remove(old);
        this.map.set(to, g); this.slide(g, to, g.position.y > .1 ? 0 : g.userData.k[1] === 'n' ? .9 : .28);
        if (/[kq]/.test(m.flags || '')) { const k = m.flags.includes('k'), r = m.from[1]; let a = (k ? 'h' : 'a') + r, b = (k ? 'f' : 'd') + r; if (o.reverse) [a, b] = [b, a]; const t = this.map.get(a); if (t) { this.map.delete(a); this.map.set(b, t); this.slide(t, b, .8); } }
      }
    }
    for (const [sq, g] of this.map) { const w = want.get(sq); if (!w || g.userData.k !== w.color + w.type) { this.men.remove(g); this.map.delete(sq); } }
    for (const [sq, w] of want) if (!this.map.has(sq)) this.map.set(sq, this.piece(w, sq));
    this.draw();
  }
  mark(sq, color, op, shape = 'square') {
    const G = (this.shapes ||= { square: new T.PlaneGeometry(1, 1), dot: new T.CircleGeometry(.15, 24), ring: new T.RingGeometry(.4, .48, 40) })[shape];
    const m = new T.Mesh(G, new T.MeshBasicMaterial({ color: new T.Color(color), transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2;
    const [x, z] = this.pos(sq); m.position.set(x, .006 + this.over.children.length * .0004, z); this.over.add(m); return m;
  }
  highlight() {
    const b = this.b, irl = document.body.classList.contains('irl');
    this.over.children.slice().forEach(m => { m.material.dispose(); this.over.remove(m); });
    const last = css('--last'), bad = css('--threat'), good = css('--best');
    if (!irl) { (b.hl.last || []).forEach(s => this.mark(s, last, .5)); if (b.hl.check) this.mark(b.hl.check, bad, .6); if (b.selected) for (const s of b.dests) this.mark(s, css('--frame') === '#fdfcf0' ? '#33291c' : '#1b1035', .62, b.position.has(s) ? 'ring' : 'dot'); }
    if (b.hl.danger) this.mark(b.hl.danger, bad, .6);
    if (b.selected) this.mark(b.selected, last, .7);
    if (b.cursor) this.mark(b.cursor, css('--focus'), 1, 'ring');
    for (const k of b.marks || []) this.mark(k.sq, k.kind === 'bad' ? bad : good, .62);
    this.draw();
  }
  flash(sq, cls, ms) { const m = this.mark(sq, css(cls === 'good' ? '--best' : cls === 'bad' ? '--threat' : '--acc'), .7); this.draw(); setTimeout(() => { this.over.remove(m); this.draw(); }, ms); }
  arrows() {
    this.arrowG.children.slice().forEach(m => { m.geometry.dispose(); m.material.dispose(); this.arrowG.remove(m); });
    for (const a of this.b.arrows) {
      const [x1, z1] = this.pos(a.from), [x2, z2] = this.pos(a.to), L = Math.hypot(x2 - x1, z2 - z1) - .12, s = new T.Shape();
      [[0, .08], [L - .42, .08], [L - .42, .24], [L, 0], [L - .42, -.24], [L - .42, -.08], [0, -.08]].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
      const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(css(a.color.replace(/^var\(|\)$/g, '')) || a.color), transparent: true, opacity: .88, depthWrite: false }));
      m.position.set(x1, .03, z1); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); this.arrowG.add(m);
    }
    this.draw();
  }
  aim(e, h = 0) {
    const r = this.cv.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.cam);
    this.floor.constant = -h; return this.ray.ray.intersectPlane(this.floor, new T.Vector3());
  }
  // Une case, ou la pièce que le doigt touche si elle est plus haute que la case visée
  pick(e, menFirst = true) {
    const v = this.aim(e);
    if (menFirst) {
      const hit = this.ray.intersectObjects(this.men.children, true)[0]; let g = hit?.object; while (g && !g.userData.sq) g = g.parent;
      if (g) { const s = g.userData.sq, b = this.b, under = this.square(v); if (b.selected && under && b.dests.has(under) && !b.dests.has(s)) return under; return s; }
    }
    return this.square(v);
  }
  square(v) { if (!v) return null; const f = Math.floor(v.x + 4), r = Math.floor(4 - v.z); return f < 0 || f > 7 || r < 0 || r > 7 ? null : FILES[f] + (r + 1); }
  drag(sq, e) { const g = this.map.get(sq), v = this.aim(e, .45); if (g && v) { g.position.set(v.x, .45, v.z); this.draw(); } }
  settle() { for (const [sq, g] of this.map) { const [x, z] = this.pos(sq); if (g.userData.sq !== sq || Math.hypot(g.position.x - x, g.position.z - z, g.position.y) > .01) this.slide(g, sq, 0); } }
  orbit(dx, dy) { this.az = Math.max(-1.1, Math.min(1.1, this.az - dx * .006)); this.el = Math.max(.42, Math.min(1.5, this.el + dy * .005)); this.camera(); }
  recenter() { this.az = 0; this.el = 1.02; this.camera(); }
  project(sq) { const [x, z] = this.pos(sq), v = new T.Vector3(x + (this.flip ? -.36 : .36), 1.15, z).project(this.cam), c = this.cv, b = this.b.el; return [((v.x + 1) / 2 * c.clientWidth + c.offsetLeft) / b.clientWidth * 8, ((1 - v.y) / 2 * c.clientHeight + c.offsetTop) / b.clientHeight * 8]; }
  loop() { if (!this.raf) this.raf = requestAnimationFrame(t => this.frame(t)); }
  draw() { this.dirty = true; this.loop(); }
  frame(t) {
    this.raf = 0; for (const a of this.anims) if (!a.step(t)) this.anims.delete(a);
    if (this.cv.clientWidth) this.gl.render(this.scene, this.cam);
    if (this.anims.size) this.loop();
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.gl.dispose(); this.gl.forceContextLoss?.(); this.cv.remove(); }
}
