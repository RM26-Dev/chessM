// Vue réelle : plateau en bois et pièces tournées, vus depuis la chaise du joueur
import * as T from '../lib/three.module.min.js';
import { look } from './board.js?v=14';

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
const HORSE = [[-.2, .26], [-.25, .4], [-.21, .55], [-.09, .7], [-.12, .75], [-.22, .71], [-.33, .65], [-.41, .69], [-.42, .78], [-.36, .89], [-.24, 1.02], [-.16, 1.12], [-.12, 1.29], [-.03, 1.17], [.09, 1.12], [.2, .99], [.27, .79], [.28, .58], [.25, .42], [.24, .26]];
// Épaisseur du cheval : museau et oreilles fins, encolure large
const HEFT = (x, y) => (y > 1.12 ? .5 : x < -.2 && y > .6 ? .62 + (x + .42) * .9 : y > .6 ? .82 : 1);
// Bois et laque assortis à l'univers : pièces claires, pièces sombres, cadre
const SKIN = {
  blocs: [['#f1ead9', '#cfc3a8'], ['#1d2350', '#0b0e26'], ['#14173a', '#0a0c22']], ombres: [['#f0cf94', '#b98240'], ['#34204c', '#160a24'], ['#4a2a1c', '#1f0f0a']],
  faience: [['#f6f3ea', '#cfd6d6'], ['#1b4c86', '#0c2a50'], ['#17508f', '#0d3260']], carte: [['#e9d6a6', '#a98a50'], ['#4b3a27', '#1f170e'], ['#5a4427', '#2c2010']],
  fete: [['#fff4dc', '#ffe3ac'], ['#5a2fb0', '#45209a'], ['#5b2bb8', '#45209a']], neon: [['#b8f6ff', '#7deaff'], ['#3a1046', '#23062e'], ['#1a1540', '#0d0a24']], glace: [['#f4fbff', '#cfeaf7'], ['#1f5f88', '#143f5e'], ['#2c6f94', '#143f5e']],
  recif: [['#fff6e6', '#ffdcc4'], ['#0f5476', '#093a54'], ['#0b4a66', '#073349']], orbite: [['#f3f1ff', '#c9c2f0'], ['#2a1c6e', '#150d40'], ['#1d1a45', '#100e2a']], jungle: [['#fff3cf', '#e6cf93'], ['#5a3b26', '#33200f'], ['#6b4526', '#3d2512']],
  arcade: [['#fff6d8', '#ffd98a'], ['#4a35a0', '#2c1f66'], ['#1b1b4a', '#101030']], manoir: [['#f6ecff', '#d3bde8'], ['#47256e', '#28123f'], ['#2b1740', '#170b24']], bulles: [['#ffffff', '#fff0a8'], ['#2c3fb8', '#1a2675'], ['#1c1c1c', '#0c0c0c']],
  estampe: [['#fbeed0', '#dcc08c'], ['#33262f', '#1a1218'], ['#8c2f2f', '#5c1d1f']], craie: [['#f7f5ec', '#d9d8c8'], ['#22382f', '#13211b'], ['#6b4a2c', '#402b18']], palace: [['#fbf1dc', '#d9c08a'], ['#1c1f22', '#0c0e10'], ['#1d4a40', '#0f2c26']],
  bonbon: [['#fff6f9', '#ffdbe7'], ['#a8265f', '#8a1a4c'], ['#c43c76', '#a8265f']], club: [['#f2efe8', '#dcd6c8'], ['#2c2f34', '#1b1d21'], ['#2a2521', '#181512']]
};
// Les pièces « bois » et « noir et blanc » restent lisibles dans tous les univers
const PLAIN = { bois: [['#f7e6c4', '#d9b67c'], ['#5b3a28', '#3a2217']], net: [['#ffffff', '#e4e4e0'], ['#34363c', '#202227']] };
// Table assortie à l'univers
const TABLE = { recif: ['#0d6f8f', '#0a5872'], orbite: ['#17143a', '#0d0b24'], jungle: ['#2f7a45', '#246037'], arcade: ['#2f6fe0', '#2459bb'], manoir: ['#33204a', '#211331'], bulles: ['#ffd21f', '#f2bd00'], estampe: ['#e6cfc4', '#d3b5aa'], craie: ['#2f5445', '#234236'], palace: ['#143029', '#0c201b'], blocs: ['#1c2f9c', '#15247c'], ombres: ['#2c2050', '#1d1438'], faience: ['#7fb0b8', '#6a9ca6'], carte: ['#53633c', '#465432'], fete: ['#ff9a4d', '#e87f33'], neon: ['#15103a', '#0b0822'], glace: ['#7fb4cf', '#5f9aba'], bonbon: ['#ff9fc0', '#f07fa6'], club: ['#33383f', '#23272c'] };
// Matière des pièces : néon lumineux, glace polie, bonbon brillant
const FINISH = { recif: [{ roughness: .16, clearcoat: 1 }, { roughness: .16, clearcoat: 1 }], orbite: [{ roughness: .2, clearcoat: 1 }, { roughness: .2, clearcoat: 1 }], palace: [{ roughness: .12, clearcoat: 1 }, { roughness: .08, clearcoat: 1 }], craie: [{ roughness: .95, clearcoat: 0 }, { roughness: .95, clearcoat: 0 }], neon: [{ emissive: '#19d8f5', emissiveIntensity: .32 }, { emissive: '#ff3fa8', emissiveIntensity: .42 }], glace: [{ roughness: .1, clearcoat: 1 }, { roughness: .1, clearcoat: 1 }], bonbon: [{ roughness: .14, clearcoat: 1 }, { roughness: .14, clearcoat: 1 }], fete: [{ roughness: .24, clearcoat: .9 }, { roughness: .24, clearcoat: .9 }] };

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

let shared = null, sharedKey = '';
const skinKey = () => `${document.documentElement.dataset.world}|${css('--light')}|${css('--dark')}|${css('--frame')}|${look.skin}|${look.hq}`;
function assets() {
  if (shared && sharedKey === skinKey()) return shared;
  sharedKey = skinKey(); const own = SKIN[document.documentElement.dataset.world] || SKIN.blocs, skin = PLAIN[look.skin] ? [...PLAIN[look.skin], own[2]] : own, shade = (c, k) => `#${new T.Color(c).multiplyScalar(k).getHexString()}`;
  const fin = PLAIN[look.skin] ? [] : FINISH[document.documentElement.dataset.world] || [], tinted = document.documentElement.style.getPropertyValue('--frame'), rimC = tinted ? [tinted, shade(tinted, .75)] : skin[2];
  const geo = {};
  for (const k in PROFILE) geo[k] = [new T.LatheGeometry(PROFILE[k].map(p => new T.Vector2(...p)), 40)];
  const sh = new T.Shape(new T.CatmullRomCurve3(HORSE.map(p => new T.Vector3(...p, 0)), false, 'centripetal').getPoints(90).map(p => new T.Vector2(p.x, p.y)));
  const head = new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelThickness: .1, bevelSize: .06, bevelSegments: 8, curveSegments: 8 });
  head.translate(0, 0, -.1);
  const hp = head.attributes.position; for (let i = 0; i < hp.count; i++) hp.setZ(i, hp.getZ(i) * HEFT(hp.getX(i), hp.getY(i)));
  head.computeVertexNormals(); head.rotateY(-Math.PI / 2); geo.n.push(head);
  const eye = [-1, 1].map(s => new T.SphereGeometry(.038, 12, 8).translate(s * .165, .93, -.17));
  // Crinière sculptée le long de l'encolure
  [[.02, 1.16], [.13, 1.09], [.22, .97], [.275, .82], [.295, .66], [.28, .5]].forEach(([x, y]) => geo.n.push(new T.SphereGeometry(.075, 14, 10).scale(1.15, 1, 1).translate(0, y, x)));
  const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  geo.k.push(box(.07, .26, .07, 0, 1.71, 0), box(.19, .07, .07, 0, 1.73, 0));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; geo.r.push(box(.13, .11, .08, 0, 1.06, .24).rotateY(a)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; geo.q.push(new T.SphereGeometry(.042, 12, 8).translate(Math.cos(a) * .25, 1.435, Math.sin(a) * .25)); }
  const mat = {
    w: new T.MeshPhysicalMaterial({ map: wood(...skin[0], 11), roughness: .42, clearcoat: .45, clearcoatRoughness: .3, ...fin[0] }),
    b: new T.MeshPhysicalMaterial({ map: wood(...skin[1], 23), roughness: .36, clearcoat: .55, clearcoatRoughness: .25, ...fin[1] })
  };
  return (shared = { geo, eye, mat, light: [3, 5, 9].map(s => wood(shade(css('--light'), .9), shade(css('--light'), .8), s * 91)), dark: [2, 7, 8].map(s => wood(shade(css('--dark'), .66), shade(css('--dark'), .54), s * 77)), rim: wood(...rimC, 41, 1) });
}

export class View3D {
  constructor(board) {
    this.b = board; this.map = new Map(); this.anims = new Set(); this.az = 0; this.el = 1.02;
    const cv = this.cv = document.createElement('canvas'); cv.className = 'c3d'; board.el.prepend(cv);
    this.gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    this.gl.shadowMap.enabled = look.hq; this.gl.shadowMap.type = T.PCFSoftShadowMap;
    this.gl.toneMapping = T.NeutralToneMapping;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, .1, 90);
    this.ray = new T.Raycaster(); this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.skin = skinKey(); this.build(); this.tune(false);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (board.v3 !== this) return; board.set3d(false); board.onLost3d?.(); });
  }
  build() {
    const A = this.A = assets(), S = this.scene;
    // Éclairage doux de pièce : quelques panneaux lumineux servent de reflets
    const env = new T.Scene(); env.background = new T.Color('#8b857c');
    for (const [x, y, z, w, h, k] of [[0, 9, 0, 9, 9, 5], [-9, 4, 2, 5, 6, 3], [8, 5, -5, 5, 5, 2]]) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * .95, k * .86), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    }
    const pm = new T.PMREMGenerator(this.gl); S.environment = pm.fromScene(env, .03).texture; S.environmentIntensity = .5; pm.dispose();
    // Lumière douce de face : le devant des pièces sombres se détache des cases
    const face = this.face3 = new T.DirectionalLight('#ffffff', .8); face.position.set(1, 5, 10); S.add(face);
    const sun = new T.DirectionalLight('#fff6e8', 1.7); sun.position.set(-5, 10, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 24 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; S.add(sun);
    this.root = new T.Group(); S.add(this.root);
    const rim = new T.Mesh(new T.BoxGeometry(9.1, .42, 9.1), new T.MeshPhysicalMaterial({ map: A.rim, roughness: .45, clearcoat: .4 })); rim.position.y = -.225; rim.receiveShadow = rim.castShadow = true; this.root.add(rim);
    const tile = new T.BoxGeometry(1, .04, 1), mats = [A.light, A.dark].map(l => l.map(map => new T.MeshPhysicalMaterial({ map, roughness: .5, clearcoat: .3, clearcoatRoughness: .35 })));
    for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) {
      const m = new T.Mesh(tile, mats[(f + r) % 2 ? 0 : 1][(f * 5 + r * 3) % 3]); m.position.set(f - 3.5, -.02, 3.5 - r); m.receiveShadow = true; this.root.add(m);
    }
    const tint = TABLE[document.documentElement.dataset.world] || TABLE.blocs;
    const table = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: wood(...tint, 19, 20), roughness: 1, envMapIntensity: .3 })); table.position.y = -.44; table.receiveShadow = true; S.add(table);
    S.background = new T.Color(tint[1]); 
    this.props = new T.Group(); S.add(this.props); this.taken = new T.Group(); this.props.add(this.taken);
    if (this.b.scene) this.buildClock();
    this.coords = new T.Group(); this.root.add(this.coords);
    this.over = new T.Group(); this.root.add(this.over); this.arrowG = new T.Group(); this.root.add(this.arrowG); this.men = new T.Group(); this.root.add(this.men);
  }
  // Pendule posée derrière le plateau, à presser comme en club
  buildClock() {
    const g = this.clock = new T.Group(), dark = new T.MeshPhysicalMaterial({ color: '#23201f', roughness: .45, clearcoat: .4 });
    const body = new T.Mesh(new T.BoxGeometry(3.3, 1, .9), dark); body.position.y = .5; g.add(body);
    this.face = document.createElement('canvas'); this.face.width = 660; this.face.height = 200;
    this.faceTex = new T.CanvasTexture(this.face); this.faceTex.colorSpace = T.SRGBColorSpace;
    const f = new T.Mesh(new T.PlaneGeometry(3.1, .94), new T.MeshBasicMaterial({ map: this.faceTex, toneMapped: false })); f.position.set(0, .5, .46); g.add(f);
    this.keys = [-1, 1].map(s => { const k = new T.Mesh(new T.BoxGeometry(1.45, .16, .6), new T.MeshPhysicalMaterial({ color: '#d9d2c4', roughness: .4, clearcoat: .4 })); k.position.set(s * .8, 1.06, 0); g.add(k); return k; });
    g.traverse(m => { m.castShadow = true; }); g.position.set(2.7, -.4, -6.1); g.rotation.x = -.42; g.visible = false; this.props.add(g);
  }
  setClock(c) {
    if (!this.clock) return;
    const sig = c ? Object.values(c).join() : ''; if (sig === this.clockSig) return; this.clockSig = sig;
    if (this.clock.visible !== !!c) { this.clock.visible = !!c; this.camera(); this.takenSig = null; this.lay(this.b.position); }
    if (!c) { this.draw(); return; }
    const x = this.face.getContext('2d'), acc = css('--acc'), ink = css('--acc-ink');
    x.fillStyle = '#23201f'; x.fillRect(0, 0, 660, 200); x.textAlign = 'center';
    [['Toi', c.me, c.on], [c.name, c.opp, !c.on]].forEach(([n, t, on], i) => {
      const L = i * 330 + 10; x.fillStyle = on ? (c.press ? acc : '#f4efe4') : '#8d877c'; x.fillRect(L, 10, 310, 180);
      x.fillStyle = on && c.press ? ink : '#15120f'; x.font = '700 92px Figtree, sans-serif'; x.fillText(t, L + 155, 112); x.font = '600 38px Figtree, sans-serif'; x.fillText(n, L + 155, 168);
    });
    this.faceTex.needsUpdate = true; this.keys[0].position.y = c.on ? 1.08 : .98; this.keys[1].position.y = c.on ? .98 : 1.08; this.keys[0].material.color.set(c.press ? acc : '#d9d2c4');
    this.draw();
  }
  hitClock(e) { if (!this.clock?.visible) return false; this.aim(e); return this.ray.intersectObject(this.clock, true).length > 0; }
  showCoords(on) { this.coords.visible = on; this.draw(); }
  // Pièces prises, rangées au bord de la table
  lay(want) {
    if (!this.b.scene) return;
    if (!this.clock?.visible) { this.taken.clear(); this.takenSig = null; return; }
    const n = {}; for (const p of want.values()) n[p.color + p.type] = (n[p.color + p.type] || 0) + 1;
    const sig = JSON.stringify(n); if (sig === this.takenSig) return; this.takenSig = sig; this.taken.clear();
    const mine = this.b.orientation;
    for (const c of ['w', 'b']) {
      const out = [...'qrbnp'].flatMap(t => Array(Math.max(0, { q: 1, r: 2, b: 2, n: 2, p: 8 }[t] - (n[c + t] || 0))).fill(t)), step = Math.min(.62, 4.6 / Math.max(1, out.length));
      out.forEach((t, i) => { const g = this.model({ type: t, color: c }); g.scale.multiplyScalar(.62); g.position.set(-4.1 + i * (c === mine ? step : Math.max(step, .5)), -.44, c === mine ? -5.5 : 5.15); this.taken.add(g); });
    }
  }
  label(t) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#f1dcb4'; x.font = '700 46px Figtree, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 32, 34);
    const m = new T.Mesh(new T.PlaneGeometry(.4, .4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true })); m.position.y = -.012;
    return m;
  }
  orient() {
    const flip = this.b.orientation === 'b'; this.flip = flip; this.props.rotation.y = flip ? Math.PI : 0; this.takenSig = null; this.lay(this.b.position);
    this.coords.children.slice().forEach(m => { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); this.coords.remove(m); });
    for (let i = 0; i < 8; i++) {
      const s = flip ? -1 : 1, a = this.label(FILES[i]), r = this.label(String(i + 1));
      a.position.x = i - 3.5; a.position.z = 4.27 * s; r.position.x = -4.27 * s; r.position.z = 3.5 - i;
      if (flip) { a.rotation.y = r.rotation.y = Math.PI; } this.coords.add(a, r);
    }
    this.camera();
  }
  camera() {
    // Recule juste assez pour que tout le plateau tienne dans l'image, bien centré
    const a = this.az + (this.flip ? Math.PI : 0), e = this.el, dir = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const back = this.flip ? 1 : -1, pts = [];
    for (const x of [-4.6, 4.6]) for (const z of [-4.6, 4.6]) pts.push([x, -.4, z], [x * .9, 1.25, z * .9]);
    if (this.clock?.visible) pts.push([4.4 * -back, 1, 6.4 * back], [-4.4, -.4, 5.4 * back], [-4.4, .5, -5.6 * back], [4.4, .5, -5.6 * back]);
    const at = new T.Vector3(), up = new T.Vector3(), side = new T.Vector3(), v = new T.Vector3(); let d = 24;
    for (let i = 0; i < 7; i++) {
      this.cam.position.copy(at).addScaledVector(dir, d); this.cam.lookAt(at); this.cam.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of pts) { v.set(...p).project(this.cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const h = d * Math.tan(this.cam.fov * Math.PI / 360); side.setFromMatrixColumn(this.cam.matrixWorld, 0); up.setFromMatrixColumn(this.cam.matrixWorld, 1);
      at.addScaledVector(up, (y0 + y1) / 2 * h).addScaledVector(side, (x0 + x1) / 2 * h * this.cam.aspect);
      d *= Math.max(x1 - x0, y1 - y0) / 1.95;
    }
    this.cam.position.copy(at).addScaledVector(dir, d); this.cam.lookAt(at); this.cam.updateMatrixWorld(); this.b.drawBadge(); this.draw();
  }
  resize() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, look.hq ? 2 : 1.25)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.camera();
  }
  pos(sq) { return [sq.charCodeAt(0) - 100.5, 4.5 - +sq[1]]; }
  model(p) {
    const g = new T.Group(); for (const geo of this.A.geo[p.type]) { const m = new T.Mesh(geo, this.A.mat[p.color]); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (p.type === 'n') for (const e of this.A.eye) g.add(new T.Mesh(e, this.A.mat[p.color === 'w' ? 'b' : 'w']));
    if (p.type === 'n') g.rotation.y = Math.PI / 2 - .4 + (p.color === 'b' ? Math.PI : 0);
    g.scale.set(1.12, .86, 1.12); return g;
  }
  piece(p, sq) {
    const g = this.model(p);
    const [x, z] = this.pos(sq); g.position.set(x, 0, z); g.userData = { k: p.color + p.type, sq }; this.men.add(g);
    return g;
  }
  slide(g, sq, hop) {
    const [x, z] = this.pos(sq), a = g.position.clone(), t0 = performance.now(); g.userData.sq = sq;
    if (document.body.classList.contains('no-anim') || matchMedia('(prefers-reduced-motion: reduce)').matches) { g.position.set(x, 0, z); return; }
    const an = { g, step: t => { const k = Math.min(1, (t - t0) / Math.max(1, look.speed * 1.6)), e = 1 - (1 - k) ** 3; g.position.set(a.x + (x - a.x) * e, a.y * (1 - e) + Math.sin(k * Math.PI) * hop, a.z + (z - a.z) * e); return k < 1; } };
    for (const o of this.anims) if (o.g === g) this.anims.delete(o); this.anims.add(an); this.loop();
  }
  sync(want, o = {}) {
    this.lay(want);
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
    if (!irl) { (b.hl.last || []).forEach(s => this.mark(s, last, .5)); if (b.hl.check) this.mark(b.hl.check, bad, .6); if (b.selected && !b.hideDests) for (const s of b.dests) this.mark(s, document.documentElement.dataset.world === 'neon' ? '#ffe14a' : css('--frame') === '#fdfcf0' ? '#33291c' : '#1b1035', .62, b.position.has(s) ? 'ring' : 'dot'); }
    for (const m of b.pre || []) for (const s of [m.from, m.to]) this.mark(s, css('--pre'), .62);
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
      this.scene.updateMatrixWorld();
      const hit = this.ray.intersectObjects(this.men.children, true)[0]; let g = hit?.object; while (g && !g.userData.sq) g = g.parent;
      if (g) { const s = g.userData.sq, b = this.b, under = this.square(v); if (b.selected && under && b.dests.has(under) && !b.dests.has(s)) return under; return s; }
    }
    return this.square(v);
  }
  square(v) { if (!v) return null; const f = Math.floor(v.x + 4), r = Math.floor(4 - v.z); return f < 0 || f > 7 || r < 0 || r > 7 ? null : FILES[f] + (r + 1); }
  drag(sq, e) { const g = this.map.get(sq), v = this.aim(e, .45); if (g && v) { g.position.set(v.x, .45, v.z); this.draw(); } }
  settle() { for (const [sq, g] of this.map) { const [x, z] = this.pos(sq); if (g.userData.sq !== sq || Math.hypot(g.position.x - x, g.position.z - z, g.position.y) > .01) this.slide(g, sq, 0); } }
  orbit(dx, dy) { this.az = Math.max(-1.1, Math.min(1.1, this.az - dx * .006)); this.el = Math.max(.65, Math.min(1.5, this.el + dy * .005)); this.camera(); }
  skinNow() { return skinKey(); }
  setView(top) { this.az = 0; this.el = top ? 1.5 : look.tilt * Math.PI / 180; this.camera(); }
  // Luminosité et contraste choisis dans les paramètres
  tune(view = true) {
    this.gl.toneMappingExposure = look.light3d; this.cv.style.filter = look.contrast3d === 1 ? '' : `contrast(${look.contrast3d})`;
    if (view) this.setView(this.b.topView); else this.draw();
  }
  // Quarts de tour du plateau vide, pour apprendre à l'orienter
  turn(q) { this.root.rotation.y = -q * Math.PI / 2; this.draw(); }
  recenter() { this.az = 0; this.el = look.tilt * Math.PI / 180; this.camera(); }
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
