// The rest of the campus: railway and train, station, university buses, tea stalls, playing fields.
// Positions come from the map; the forms follow photographs where NOTES.md says so and are simplified.
import * as THREE from 'three';
import { Geo, rgb, rng, Line, inPoly } from '../util.js';
import { campus } from './light.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Local frame: at(u, y, v) with u along the direction (dx, dz) and v to its right-hand side. */
export class Kit {
  constructor(scene, x, z, dx = 1, dz = 0) { const l = Math.hypot(dx, dz); this.scene = scene; this.g = new Geo(); this.x = x; this.z = z; this.dx = dx/l; this.dz = dz/l; }
  at(u, y, v) { return [this.x + u*this.dx - v*this.dz, y, this.z + u*this.dz + v*this.dx]; }
  box(u, y0, y1, v, hu, hv, col, bottom = false) { const c = this.at(u, (y0+y1)/2, v); this.g.box(c[0], c[1], c[2], hu, (y1-y0)/2, hv, col, this.dx, this.dz, bottom); }
  tube(p, r, seg, col, cap) { this.g.tube(p.map(q => V(...this.at(...q))), typeof r === 'number' ? p.map(() => r) : r, seg, col, cap); }
  quad(a, b, c, d, col, two) { const P = [a, b, c, d].map(q => this.at(...q)); this.g.quad(...P, col); if (two) this.g.quad(P[1], P[0], P[3], P[2], col); }
  /** Prism: outline in the u-y plane, extruded from v0 to v1. Outline counter-clockwise seen from +v. */
  prism(o, v0, v1, col, side = col) { const sh = o.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(sh, []); for (const [v, s] of [[v1, 1], [v0, -1]]) { const b = this.g.n; o.forEach(p => { const q = this.at(p[0], p[1], v); this.g.v(...q, -this.dz*s, 0, this.dx*s, 0, 0, col); }); f.forEach(t => this.g.idx.push(...(s > 0 ? [b+t[0], b+t[1], b+t[2]] : [b+t[0], b+t[2], b+t[1]]))); }
    o.forEach((p, i) => { const q = o[(i+1)%o.length]; this.quad([p[0], p[1], v1], [p[0], p[1], v0], [q[0], q[1], v0], [q[0], q[1], v1], side); }); }
  text(t, u, y, v, w, h, bg, fg, face = 1, sub) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(64, Math.round(1024*h/w)); const q = c.getContext('2d'), H = c.height; if (bg) { q.fillStyle = bg; q.fillRect(0, 0, 1024, H); } q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; const put = (s, y, m) => { let z = m; do { q.font = `700 ${z}px "Hind Siliguri"`; z -= 3; } while (q.measureText(s).width > 960); q.fillText(s, 512, y); }; if (sub) { put(t, H*.36, H*.52); put(sub, H*.77, H*.26); } else put(t, H*.54, H*.72);
    const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), campus(new THREE.MeshStandardMaterial({ map: x, roughness: .7, transparent: !bg, alphaTest: bg ? 0 : .3 }), { n: 1 })); m.position.set(...this.at(u, y, v)); m.rotation.y = Math.atan2(-this.dz*face, this.dx*face); this.scene.add(m); return m; }
  done(grime = .3) { const me = new THREE.Mesh(this.g.build(), Kit.mat(grime)); me.castShadow = me.receiveShadow = true; this.scene.add(me); return me; }
  static mat(grime) { return Kit.m[grime] ||= campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), { grime }); }
}
Kit.m = {};
const col = { rail: rgb(0x6d5a4c), ballast: rgb(0x8d857a), sleeper: rgb(0x9b968b), white: rgb(0xe9ebe8), blue: rgb(0x2b84c0), dark: rgb(0x23272b), glass: rgb(0x35434b), red: rgb(0xb02a26), green: rgb(0x1f6d45), wood: rgb(0x7a5434), bamboo: rgb(0xb89b5e), tin: rgb(0x9da4a5), rust: rgb(0x8a5f45), brick: rgb(0x9a4f3b), conc: rgb(0xb5afa2), yellow: rgb(0xe0b23a) };

// ---------- railway ----------
export function railway(scene, P) {
  const pts = P.rails[0]; if (!pts) return null; const L = new Line(pts), a = L.project(-1000, -862).s, b = L.project(2270, -866).s, g = new Geo(); let n = 0; const rows = [];
  const cut = (x, z) => P.roads.some(q => q.pts.some((p, i) => i && crosses(q.pts[i-1], p, x, z, q.width/2 + 1))); // level crossings are paved
  for (let s = a; s < b; s += 12) { const p = L.at(s+6), h = .16; if (!cut(p.x, p.z)) { const w = [[-2.3, 0], [-1.45, h], [1.45, h], [2.3, 0]], q = [L.at(s), L.at(Math.min(b, s+12))]; for (let i = 0; i < 3; i++) { const Q = (e, k) => [e.x - e.dz*w[k][0], w[k][1], e.z + e.dx*w[k][0]]; g.quad(Q(q[0], i+1), Q(q[1], i+1), Q(q[1], i), Q(q[0], i), col.ballast); } } for (const o of [-.84, .84]) { const c = L.at(s+6, o); g.box(c.x, .27, c.z, 6.02, .05, .035, col.rail, c.dx, c.dz); } }
  const me = new THREE.Mesh(g.build(), Kit.mat(.3)); me.material = campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }), { n: 1 }); me.receiveShadow = true; scene.add(me);
  for (let s = a; s < b; s += 1.05) rows.push(s); const sg = new Geo(); sg.box(0, .17, 0, .12, .06, 1.25, col.sleeper); const im = new THREE.InstancedMesh(sg.build(), me.material, rows.length), m = new THREE.Matrix4(); rows.forEach(s => { const p = L.at(s); if (cut(p.x, p.z)) return; m.makeRotationY(-Math.atan2(p.dz, p.dx)); m.setPosition(p.x, 0, p.z); im.setMatrixAt(n++, m); }); im.count = n; im.frustumCulled = false; im.receiveShadow = true; scene.add(im);
  // train: a diesel locomotive and seven coaches in a Bangladesh Railway style livery (simplified)
  const lo = new Geo(), co = new Geo(), W = 1.45, B = (g, x, y0, y1, z, hx, hz, c) => g.box(x, (y0+y1)/2, z, hx, (y1-y0)/2, hz, c, 1, 0, true);
  B(lo, 0, 1, 1.35, 0, 8, W, col.dark); B(lo, -1.6, 1.35, 3.5, 0, 5.6, 1.05, rgb(0x1f4f9a)); B(lo, 5.2, 1.35, 3.95, 0, 1.5, W, rgb(0x1f4f9a)); B(lo, 7.2, 1.35, 3.1, 0, .7, 1.05, rgb(0x1f4f9a)); for (const s of [-1, 1]) { B(lo, -.4, 1.9, 2.2, s*1.06, 6.7, .02, col.white); B(lo, 5.2, 2.7, 3.5, s*1.46, 1.1, .02, col.glass); } for (const x of [6.71, 3.69]) B(lo, x, 2.8, 3.5, 0, .02, 1.1, col.glass); B(lo, -1.6, 3.5, 3.7, 0, 4.8, .7, col.dark); B(lo, 7.92, 2.5, 2.8, 0, .03, .22, rgb(0xfff2c0));
  B(co, 0, 1, 1.2, 0, 9.6, 1.3, col.dark); B(co, 0, 1.2, 3.55, 0, 9.7, W, rgb(0x0f6b45)); B(co, 0, 3.55, 3.85, 0, 9.6, 1.2, col.white); for (const s of [-1, 1]) { B(co, 0, 1.45, 1.95, s*(W+.01), 9.7, .012, col.white); B(co, 0, 1.36, 1.45, s*(W+.012), 9.7, .012, col.red); B(co, 0, 1.95, 2.04, s*(W+.012), 9.7, .012, col.red); B(co, 0, 3.3, 3.42, s*(W+.012), 9.7, .012, col.red); for (let i = 0; i < 10; i++) B(co, -7.4+i*1.64, 2.1, 2.95, s*(W+.015), .55, .015, col.glass); for (const x of [-9, 9]) B(co, x, 1.3, 3.15, s*(W+.02), .38, .015, col.green); }
  for (const [g, h] of [[lo, 5.4], [co, 7]]) for (const s of [-1, 1]) for (const o of [-.9, .9]) for (const z of [-.8, .8]) g.tube([V(s*h+o, .75, z-.07), V(s*h+o, .75, z+.07)], [.45, .45], 10, col.dark, true);
  const tm = campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), { n: 1 }), cars = [new THREE.Mesh(lo.build(), tm)]; const cg = co.build(); for (let i = 0; i < 7; i++) cars.push(new THREE.Mesh(cg, tm)); cars.forEach(c => { c.castShadow = true; c.visible = false; c.frustumCulled = true; scene.add(c); });
  const run = b - a + 170, period = run/14 + 35; let head = null; return { line: L, a, b, at: 0, update(t) { const k = Math.floor(t/period), f = (t - k*period)*14, dir = k%2 ? -1 : 1; head = f < run ? f : null; if (head === null) this.pos = null; else { const H = dir > 0 ? a + f : b - f, T = H - dir*146, x0 = L.at(Math.max(0, H)).x, x1 = L.at(Math.max(0, T)).x; this.pos = { lo: Math.min(x0, x1), hi: Math.max(x0, x1), head: x0, dir }; } cars.forEach((c, i) => { const s = f - (i ? 9 + 20.2*i - 1.4 : 0), S = dir > 0 ? a + s : b - s; c.visible = s > 6 && s < b - a - 6; if (!c.visible) return; const p = L.at(S); c.position.set(p.x, .32, p.z); c.rotation.y = Math.atan2(-p.dz*dir, p.dx*dir); }); }, get head() { return head; } };
}
function crosses(a, b, x, z, m) { const dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx+dz*dz, t = l ? Math.max(0, Math.min(1, ((x-a[0])*dx+(z-a[1])*dz)/l)) : 0; return Math.hypot(x-a[0]-dx*t, z-a[1]-dz*t) < m + 5; }
/** Platform and name board beside the line at the mapped station. Length and roof are estimates. */
export function station(scene, P, rail) {
  const L = rail.line, c = L.project(854.75, -857).s, p = L.at(c, 4), k = new Kit(scene, p.x, p.z, p.dx, p.dz); // platform on the campus (south) side
  k.box(0, 0, .85, 1.6, 75, 2.6, col.conc); k.box(0, .85, .9, -.75, 75, .16, col.yellow); for (let u = -36; u <= 36; u += 9) { k.tube([[u, .85, 2.2], [u, 4.1, 2.2]], .09, 8, col.green); k.box(u, 4, 4.1, 1.8, .06, 2.4, col.green); } k.quad([-38, 4.35, -.9], [38, 4.35, -.9], [38, 4.05, 2.2], [-38, 4.05, 2.2], col.tin, true); k.quad([-38, 4.05, 2.2], [38, 4.05, 2.2], [38, 4.35, 4.4], [-38, 4.35, 4.4], col.tin, true);
  for (let u = -30; u <= 30; u += 12) { k.box(u, .85, 1.3, 3.1, .9, .2, col.brick); } for (const u of [-60, 60]) { for (const o of [-1.7, 1.7]) k.tube([[u+o, .8, 2.6], [u+o, 3.6, 2.6]], .07, 6, col.dark); for (const f of [1, -1]) k.text('রাজশাহী বিশ্ববিদ্যালয়', u, 2.9, 2.6 + f*.03, 3.9, 1.35, '#f2c935', '#1c1c1c', f, 'Rajshahi University'); }
  k.box(-77, 0, .43, 1.6, 2, 2.6, col.conc); k.box(77, 0, .43, 1.6, 2, 2.6, col.conc); k.done(); const q = [k.at(-75,0,-1), k.at(75,0,-1), k.at(75,0,4.2), k.at(-75,0,4.2)]; q.forEach((a, i) => { const b = q[(i+1)%4]; P.segs.push([a[0], a[2], b[0], b[2], 'l']); });
}

// ---------- tea stalls ----------
/** A seat kept free for the visitor; f = -1 looks back at the kit's front, +1 away from it. */
export function tea(P, k, u, v, f, kind, bn, en) { const p = k.at(u, 0, v); (P.tea ||= []).push({ x: p[0], z: p[2], fx: -k.dz*f, fz: k.dx*f, kind, bn, en }); }
export function stall(scene, P, x, z, name, seed = 1, en = '') { // open bamboo-and-tin stall with benches in front; real position, typical form
  const r = rng(seed*97), q = near(P, x, z), k = new Kit(scene, x, z, q.dx, q.dz), w = 1.7 + r()*.5, d = 1.15, cl = [rgb(0x2b6f8f), rgb(0x9a3b32), rgb(0x3b7a4e), rgb(0xc58a2c)][r()*4|0];
  for (const u of [-w, 0, w]) for (const v of [-d, d]) k.tube([[u, 0, v], [u, v < 0 ? 2.75 : 2.3, v]], .045, 6, col.bamboo); k.quad([-w-.35, 2.82, -d-.35], [-w-.35, 2.2, d+.8], [w+.35, 2.2, d+.8], [w+.35, 2.82, -d-.35], col.tin, true); for (let i = 0; i < 9; i++) { const u = -w-.2 + i*(w*2+.4)/8; k.box(u, 0, 0, 0, 0, 0, col.tin); }
  k.quad([-w, .1, -d], [w, .1, -d], [w, 2.6, -d], [-w, 2.6, -d], cl, true); k.quad([-w, .1, -d], [-w, .1, d*.4], [-w, 1.5, d*.4], [-w, 2.6, -d], col.bamboo, true);
  k.box(0, 0, .86, d-.25, w-.05, .3, col.wood); k.box(0, .86, .9, d-.25, w, .36, rgb(0xa88a5c)); for (let i = 0; i < 7; i++) { const u = -w+.3 + i*.34, c = k.at(u, 1.02, d-.3); k.g.tube([V(c[0], .9, c[2]), V(c[0], 1.16, c[2])], [.075, .07], 8, [rgb(0xd9c27a), rgb(0xb5652c), rgb(0xe5dfd0)][i%3], true); } const s = k.at(w-.45, 0, d-.35); k.box(w-.45, .9, 1.05, d-.35, .28, .22, col.dark); k.g.ball(s[0], 1.2, s[2], .17, .16, .17, col.tin, 10, 7); k.tube([[w-.62, 1.2, d-.35], [w-.8, 1.32, d-.35]], .025, 5, col.tin); for (let i = 0; i < 6; i++) k.box(-w+.3+i*.4, 1.75, 1.95, -d+.12, .1, .06, [col.red, col.yellow, col.green, col.blue][i%4]); k.box(0, 1.7, 1.74, -d+.15, w-.1, .14, col.wood);
  for (const [u, v] of [[-1.1, 2.5], [1.1, 2.7], [0, 3.8]]) { k.box(u, .4, .45, v, .8, .16, col.wood, true); for (const o of [-.65, .65]) k.box(u+o, 0, .4, v, .04, .13, col.wood); const c = k.at(v > 3.5 ? u - .45 : u, 0, v); (P.stallSeats ||= []).push({ x: c[0], z: c[2], dx: k.dx, dz: k.dz, side: 1, fix: v > 3.5 }); } tea(P, k, .4, 3.8, -1, 'tea', name || 'চায়ের দোকান', en || 'Tea stall');
  if (name) k.text(name, 0, 2.03, d+.83, w*1.7, .34, '#7c1f1f', '#fff3cf'); k.done(.25); const c = [k.at(-w,0,-d), k.at(w,0,-d), k.at(w,0,d), k.at(-w,0,d)]; c.forEach((a, i) => { const b = c[(i+1)%4]; P.segs.push([a[0], a[2], b[0], b[2], 'l']); });
}
/** Direction of the nearest road or path, turned so that the front (v > 0) looks at it. */
export function near(P, x, z) { let b = { d: 1e9 }; for (const q of [...P.roads, ...P.paths]) for (let i = 1; i < q.pts.length; i++) { const [ax, az] = q.pts[i-1], [cx, cz] = q.pts[i], dx = cx-ax, dz = cz-az, l = dx*dx+dz*dz; if (!l) continue; const t = Math.max(0, Math.min(1, ((x-ax)*dx+(z-az)*dz)/l)), X = ax+dx*t, Z = az+dz*t, d = Math.hypot(x-X, z-Z); if (d < b.d) b = { d, X, Z }; } const vx = b.X-x, vz = b.Z-z, l = Math.hypot(vx, vz) || 1; return { dx: vz/l, dz: -vx/l, d: b.d }; }

// ---------- playing fields ----------
export function goals(scene, list) { const g = new Geo(), w = rgb(0xeeeeea), T = (a, b, r = .06) => g.tube([V(...a), V(...b)], [r, r], 6, w); for (const [x, z, dx, dz, len] of list) for (const s of [-1, 1]) { const cx = x + dx*len/2*s, cz = z + dz*len/2*s, nx = -dz, nz = dx, A = [cx-nx*3.66, 0, cz-nz*3.66], B = [cx+nx*3.66, 0, cz+nz*3.66]; T(A, [A[0], 2.44, A[2]]); T(B, [B[0], 2.44, B[2]]); T([A[0], 2.44, A[2]], [B[0], 2.44, B[2]]); for (const q of [A, B]) T([q[0], 2.44, q[2]], [q[0]+dx*s*1.6, 0, q[2]+dz*s*1.6], .03); } const m = new THREE.Mesh(g.build(), Kit.mat(.1)); m.castShadow = true; scene.add(m); }
export { col, inPoly };
