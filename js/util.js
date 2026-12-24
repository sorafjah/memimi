import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';
import { Labels } from './labels.js?v=20261224a';
export { T };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const V = (x = 0, y = 0, z = 0) => Array.isArray(x) ? new T.Vector3(...x) : new T.Vector3(x, y, z);
export const seeded = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
export function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export const backdrop = (a, b, c) => canvasTex(64, 256, (g, w, h) => { const l = g.createRadialGradient(w / 2, h * .42, 4, w / 2, h * .42, h * .75); l.addColorStop(0, a); l.addColorStop(.55, b); l.addColorStop(1, c); g.fillStyle = l; g.fillRect(0, 0, w, h); });
let env = null; export const getEnv = () => env;
export function makeEnv(r) {
  const s = new T.Scene(); s.background = new T.Color('#85889a');
  const b = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  b('#ffffff', 5, 6, 5, 0, 8, 2); b('#ffffff', 2.6, 3, 7, -8, 3, 4); b('#ffe9d6', 1.8, 3, 7, 8, 2, 3); b('#43485e', 1, 20, 20, 0, -7, 0);
  const p = new T.PMREMGenerator(r); env = p.fromScene(s, .03).texture;
}
export class Path {
  constructor(p) { this.p = p.map(q => q.isVector3 ? q : V(q)); this.d = [0]; for (let i = 1; i < p.length; i++) this.d.push(this.d[i - 1] + this.p[i].distanceTo(this.p[i - 1])); this.len = this.d[p.length - 1]; }
  at(u, o = V()) { const x = clamp(u, 0, 1) * this.len; let a = 0, b = this.d.length - 1; while (b - a > 1) { const m = a + b >> 1; this.d[m] <= x ? a = m : b = m; } return o.lerpVectors(this.p[a], this.p[b], (x - this.d[a]) / (this.d[b] - this.d[a] || 1)); }
}
export const smoothPath = (p, n) => new Path(new T.CatmullRomCurve3(p.map(q => V(q))).getPoints(n));
// 光の線：折れ線を、細い棒と動く粒で描く（位置は毎回、折れ線と時刻から計算する）
const M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = V(0, 1, 0), A = V(), B = V(), D = V(), SC = V();
export class Wires {
  constructor(max, r = .02, dotR = .055) {
    this.max = max; const g = new T.CylinderGeometry(1, 1, 1, 7, 1, true); this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ transparent: true, opacity: .9, toneMapped: false }), max); this.d = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), max); this.r = r; this.dr = dotR; this.grp = new T.Group(); this.grp.add(this.m, this.d); this.L = []; for (const o of [this.m, this.d]) { o.count = 0; o.frustumCulled = false; o.setColorAt(0, new T.Color('#fff')); }
  }
  // L: [{ p:Path, c:色, dash, a:明るさ, upto:0〜1, dots }]
  set(L) { this.L = L.map(l => ({ ...l, p: l.p instanceof Path ? l.p : new Path(l.p), col: new T.Color(l.c) })); }
  draw(t, speed = 1.6) {
    let n = 0, k = 0; const cam = this.cam, near = (q, r, f) => cam ? Math.min(r, f * Math.max(0, q.distanceTo(cam.p) - .25)) : r, seg = (a, b, r, c) => { D.subVectors(b, a); if (cam && D.length() > .3) { const m = Math.ceil(D.length() / .25), a0 = a.clone(), b0 = b.clone(), cam0 = V(), cam1 = V(); for (let i = 0; i < m; i++) seg(cam0.lerpVectors(a0, b0, i / m).clone(), cam1.lerpVectors(a0, b0, (i + 1) / m).clone(), r, c); return; } if (cam) { r = near(SC.addVectors(a, b).multiplyScalar(.5), r, .005); if (r < .0008) return; } const l = D.length(); if (l < 1e-4 || n >= this.max) return; Q.setFromUnitVectors(UP, D.divideScalar(l)); this.m.setMatrixAt(n, M4.compose(SC.addVectors(a, b).multiplyScalar(.5).clone(), Q, V(r, l, r))); this.m.setColorAt(n++, c); };
    for (const l of this.L) {
      const p = l.p, U = (l.upto ?? 1) * p.len, r = this.r * (l.w || 1); if (U <= 0) continue;
      if (l.dash) for (let x = 0; x < U; x += .34) { p.at(x / p.len, A); p.at(Math.min(U, x + .2) / p.len, B); seg(A, B, r, l.col); }
      else for (let i = 1; i < p.d.length; i++) { if (p.d[i - 1] >= U) break; A.copy(p.p[i - 1]); p.d[i] > U ? p.at(U / p.len, B) : B.copy(p.p[i]); seg(A, B, r, l.col); }
      if (l.dots !== 0) { const g = l.gap || 1.5; Q.identity(); for (let x = (t * speed) % g; x < U && k < this.max; x += g) { p.at(x / p.len, A); const s = near(A, this.dr * (l.w || 1) * (l.dots || 1), .016); this.d.setMatrixAt(k, M4.compose(A, Q, V(s, s, s))); this.d.setColorAt(k++, l.col); } }
    }
    this.m.count = n; this.d.count = k; for (const o of [this.m, this.d]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}
// 場面の共通部品。外から回して見る形（fit）と、中を進む形（fly）の2つのカメラを持つ
export class World {
  constructor(host, fov = 28) { this.scene = new T.Scene(); this.fov = fov; this.cam = new T.PerspectiveCamera(fov, 1, .02, 200); this.scene.environment = env; this.w = this.h = 1; this.t = 0; this.yaw = this.pitch = 0; this.zoom = 1; this.home = [0, 0]; this.fit = [V(), 4, 3]; this.goal = this.fit; this.fly = null; this.lookYaw = this.lookPitch = 0; if (host) this.lab = new Labels(host); }
  // v: [中心, 幅の半分, 高さの半分, 横向き, 縦向き]
  view(v, now) { this.fly = null; this.lookYaw = this.lookPitch = 0; this.goal = v; this.zoom = 1; this.home = [v[3] || 0, v[4] || 0]; if (now) { this.fit = [v[0].clone(), v[1], v[2]]; [this.yaw, this.pitch] = this.home; this.yawT = null; } else [this.yawT, this.pitchT] = this.home; }
  back() { this.zoom = 1; this.lookYaw = this.lookPitch = 0; [this.yawT, this.pitchT] = this.home; }
  flyAt(p, l, fov = 55) { this.fly = { p: V(p), l: V(l), fov }; }
  // wp: [[カメラの位置, 見る点, 画角], …] をなめらかにたどる
  flyTo(st, wp, ms) { const f = this.fly, a = [[f.p.clone(), f.l.clone(), f.fov], ...wp.map(w => [V(w[0]), V(w[1]), w[2] || 55])], P = new T.CatmullRomCurve3(a.map(w => w[0]), false, 'centripetal'), L = new T.CatmullRomCurve3(a.map(w => w[1]), false, 'centripetal'), n = a.length - 1; return st.tween(ms, e => { P.getPoint(e, f.p); L.getPoint(e, f.l); const i = Math.min(n - 1, Math.floor(e * n)); f.fov = lerp(a[i][2], a[i + 1][2], e * n - i); this.lookYaw *= .9; this.lookPitch *= .9; }); }
  step(dt) { this.t += dt; const g = this.goal; if (this.fit === g) this.fit = [g[0].clone(), g[1], g[2]]; this.fit[0].lerp(g[0], 1 - Math.exp(-4 * dt)); this.fit[1] = damp(this.fit[1], g[1], 4, dt); this.fit[2] = damp(this.fit[2], g[2], 4, dt); if (this.yawT != null) { this.yaw = damp(this.yaw, this.yawT, 4, dt); this.pitch = damp(this.pitch, this.pitchT, 4, dt); if (Math.abs(this.yaw - this.yawT) + Math.abs(this.pitch - this.pitchT) < .003) this.yawT = null; } }
  update(dt) { this.step(dt); }
  prepare(w, h) {
    this.w = w; this.h = h; const c = this.cam; c.aspect = w / h;
    if (this.fly) { const f = this.fly; c.fov = w > h ? f.fov : Math.min(95, f.fov * 1.25); c.near = .02; c.far = 120; c.position.copy(f.p); c.up.set(0, 1, 0); c.lookAt(f.l); c.rotateY(this.lookYaw); c.rotateX(this.lookPitch); }
    else { c.fov = this.fov; const t = Math.tan(c.fov * Math.PI / 360), f = this.fit, a = w / h, D = Math.max(f[2] / t, f[1] / (t * a)) / this.zoom, cp = Math.cos(this.pitch); c.position.set(D * cp * Math.sin(this.yaw), D * Math.sin(this.pitch), D * cp * Math.cos(this.yaw)).add(f[0]); c.up.set(0, 1, 0); c.lookAt(f[0]); c.near = D * .1; c.far = D * 4; }
    c.updateProjectionMatrix(); c.updateMatrixWorld(); if (this.before) this.before(); if (this.lab) this.lab.lay(this);
  }
  drag(dx, dy) { if (this.fly) { this.lookYaw = clamp(this.lookYaw + dx * .004, -.9, .9); this.lookPitch = clamp(this.lookPitch + dy * .004, -.6, .6); return; } this.yawT = null; this.yaw = clamp(this.yaw - dx * .0085, -(this.yawMax ?? 9), this.yawMax ?? 9); this.pitch = clamp(this.pitch + dy * .006, -.7, .9); }
  pinch(k) { if (!this.fly) this.zoom = clamp(this.zoom * k, .8, 3); }
  px(p) { const v = p.clone().project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; }
  // さわった部分：まず線の先の点、次に形
  pickAt(x, y, anc, meshes) { let b = null, d = 26; for (const k in anc) { const [u, v] = this.px(anc[k]()), e = Math.hypot(u - x, v - y); if (e < d) { d = e; b = k; } } if (b) return b; const r = this.ray || (this.ray = new T.Raycaster()); r.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); const h = r.intersectObjects(meshes, false).find(q => q.object.visible && q.object.parent.visible); return h ? h.object.userData.pk ? h.object.userData.pk(h.point) : h.object.userData.k : null; }
}
// 回転体。軸はx。prof=[[x, 半径], …]
export function revolve(prof, a0 = 0, a1 = Math.PI * 2, seg = 64) {
  const P = [], I = [], U = [], n = prof.length; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, c = Math.cos(a), s = Math.sin(a); prof.forEach(([x, r], j) => { P.push(x, r * c, r * s); U.push(i / seg, j / (n - 1)); }); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (Math.abs(a1 - a0 - Math.PI * 2) < 1e-6) { const N = g.attributes.normal; for (let j = 0; j < n; j++) { const a = j, b = seg * n + j, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } return g;
}
export const arc = (cx, R, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx - R * Math.cos(t), R * Math.sin(t)]; });
export const flat = pts => new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))));
