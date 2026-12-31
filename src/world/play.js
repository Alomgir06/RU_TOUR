// Small things to do on the way: footballs that roll when walked into, campus cats to find, and guards at the gates who ask for a card.
// All of it is invented for fun; the cats and guards are nobody's real ones.
import * as THREE from 'three';
import { Geo, rgb, rng } from '../util.js';
import { campus } from './light.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = .14;
const FIELDS = ['1189558851', '204883372', '1195990215', '204839298'];
// near which place each cat lives, how it sits, its two colours and its name
const CATS = [['culvert', 0, 0xc98842, 0xf3e6cf, 'লালু', 'Lalu'], ['enamul', 1, 0x2b2b2b, 0xe9e5dc, 'কালু', 'Kalu'], ['tut', 0, 0xe8e2d4, 0xc48a4c, 'তুলতুলি', 'Tultuli'], ['1096871575', 1, 0x8b8a86, 0xdcd9d2, 'মেঘ', 'Megh'], ['iblishtea', 0, 0xd2954d, 0xf5ead6, 'চা-পাতা', 'Cha-pata'], ['silsila', 1, 0x4a4038, 0xb89a72, 'কাজল', 'Kajol'], ['fine', 0, 0xf1ece2, 0x33302d, 'তুলি', 'Tuli'], ['mid', 1, 0xb8733a, 0x33291f, 'শিরীষ', 'Shirish']];
function catGeo(pose, a, b) {
  const g = new Geo(), A = rgb(a), B = rgb(b), P = rgb(0xd98f86), E = rgb(0x9ab53a), D = rgb(0x15120f), leg = (x, z, h, c = B) => { g.tube([V(x, h, z), V(x + .005, .03, z)], [.028, .022], 6, A); g.ball(x + .018, .022, z, .034, .022, .025, c, 6, 4); }; let hx, hy;
  if (pose) { g.ball(0, .12, 0, .2, .105, .1, A, 12, 8); g.ball(-.1, .11, 0, .12, .1, .11, A, 10, 7); g.ball(.05, .07, 0, .14, .06, .085, B, 10, 6); for (const s of [-1, 1]) { g.ball(.2, .03, s*.05, .08, .026, .026, B, 7, 4); g.ball(-.05, .03, s*.1, .07, .026, .03, B, 7, 4); } g.tube([V(-.2, .08, 0), V(-.25, .04, .1), V(-.14, .03, .17), V(0, .03, .16)], [.03, .027, .024, .015], 6, A); hx = .19; hy = .24; }
  else { g.ball(-.05, .15, 0, .13, .14, .105, A, 12, 8); g.ball(.03, .22, 0, .09, .14, .08, A, 10, 8); g.ball(.075, .2, 0, .06, .1, .06, B, 9, 6); for (const s of [-1, 1]) { leg(.1, s*.045, .2); g.ball(-.02, .035, s*.1, .08, .034, .034, A, 7, 4); } g.tube([V(-.15, .06, 0), V(-.24, .03, .06), V(-.22, .03, .17), V(-.08, .03, .2)], [.03, .026, .023, .014], 6, A); hx = .1; hy = .4; }
  g.ball(hx, hy, 0, .082, .074, .078, A, 12, 9); g.ball(hx + .062, hy - .022, 0, .036, .028, .04, B, 8, 6); g.ball(hx + .097, hy - .01, 0, .009, .008, .012, P, 6, 4);
  for (const s of [-1, 1]) { g.tube([V(hx - .005, hy + .045, s*.045), V(hx - .005, hy + .125, s*.056)], [.034, .002], 4, A); g.ball(hx + .07, hy + .014, s*.031, .013, .016, .015, E, 7, 5); g.ball(hx + .081, hy + .014, s*.032, .005, .012, .005, D, 5, 4); for (const q of [-.4, 0, .4]) g.tube([V(hx + .085, hy - .02, s*.03), V(hx + .08, hy - .02 + q*.03, s*.12)], [.0016, .0008], 3, B); }
  if (a !== 0x2b2b2b) for (let i = 0; i < 4; i++) { const x = pose ? -.13 + i*.075 : -.13 + i*.035, y = pose ? .215 - Math.abs(i - 1.5)*.012 : .2 + i*.03; g.ball(x, y, 0, .012, .012, .06, B, 6, 3); }
  return g.build();
}
function ballGeo() { const g = new THREE.IcosahedronGeometry(R, 5), p = g.attributes.position, c = [], T = (1 + Math.sqrt(5))/2, ico = []; for (const a of [-1, 1]) for (const b of [-T, T]) ico.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize()); const v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const m = Math.max(...ico.map(q => q.dot(v))), k = m > .945 ? .035 : .86; c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
export class Play {
  constructor(scene, P, PL, hit) {
    this.P = P; this.hit = hit; const r = rng(77), ground = (x, z) => P.lifts.reduce((a, f) => Math.max(a, f(x, z, 0)), 0); this.ground = ground;
    const ok = (x, z, m) => { const q = hit.move(x, z, .001, 0); return Math.hypot(q[0]-x, q[1]-z) < .02 && P.free(x, z, m); };
    const bm = campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), { n: 1 }), bg = ballGeo(); this.balls = [];
    for (const id of FIELDS) { const f = P.green.find(g => g.id === id); if (!f) continue; const c = f.poly.reduce((a, p) => [a[0] + p[0]/f.poly.length, a[1] + p[1]/f.poly.length], [0, 0]); for (let i = 0; i < 200; i++) { const a = i*2.4, d = 3 + Math.sqrt(i)*1.6, x = c[0] + Math.cos(a)*d, z = c[1] + Math.sin(a)*d; if (!ok(x, z, .5)) continue; const m = new THREE.Mesh(bg, bm); m.castShadow = m.receiveShadow = true; m.userData.moves = true; m.position.set(x, R + .01, z); scene.add(m); this.balls.push({ m, home: [x, z], x, z, y: 0, vx: 0, vz: 0, vy: 0, f: id }); break; } }
    const cm = campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), { n: 1 }); this.cats = [];
    for (const [k, pose, a, b, bn, en] of CATS) { const p = PL.find(q => (q.id || q.key) === k); if (!p) { console.info('no place for cat', k); continue; } const [sx, sz] = p.stand; for (let i = 0; i < 400; i++) { const t = i*2.4 + r(), d = 5 + Math.sqrt(i)*.7, x = sx + Math.cos(t)*d, z = sz + Math.sin(t)*d; if (!ok(x, z, .6) || P.line.project(x, z).d < 3.6 || P.onRoad(x, z, .2)) continue; const q = nearestWay(P, x, z); if (q > 5 && d > 13 || ground(x, z) > .02) continue; const m = new THREE.Mesh(catGeo(pose, a, b), cm); m.castShadow = true; m.userData.moves = true; m.position.set(x, .01, z); m.rotation.y = r()*6.28; m.scale.setScalar(1.12); scene.add(m); this.cats.push({ m, k, x, z, bn, en, yaw: m.rotation.y, found: false }); break; } }
    this.guards = P.guards || [];
  }
  get found() { return this.cats.filter(c => c.found).length; }
  /** Moves the balls and lets nearby cats look round. Returns what happened: a cat found, a guard near by, a kick. */
  update(t, dt, pl, me) {
    const out = { cat: null, guard: null, kick: 0, near: null };
    for (const b of this.balls) { const dx = b.x - pl.x, dz = b.z - pl.z, d = Math.hypot(dx, dz), far = d > 90; b.m.visible = !far; if (far) { if (d > 160 && (b.x !== b.home[0] || b.z !== b.home[1])) { [b.x, b.z] = b.home; b.vx = b.vz = b.vy = b.y = 0; b.m.position.set(b.x, R + .01, b.z); } continue; }
      if (me && d < .52 && (pl.y || 0) < .5 && b.y < .9) { const v = Math.hypot(pl.vx, pl.vz); if (v > .35) { let ux = dx/(d || 1), uz = dz/(d || 1); ux = ux*.45 + pl.vx/v*.55; uz = uz*.45 + pl.vz/v*.55; const l = Math.hypot(ux, uz) || 1, s = 2.2 + v*1.35; b.vx = ux/l*s; b.vz = uz/l*s; b.vy = v > 4 ? 2.6 : .7; out.kick = v; } else { b.x = pl.x + dx/(d || 1)*.53; b.z = pl.z + dz/(d || 1)*.53; } }
      const v = Math.hypot(b.vx, b.vz); if (v < .04 && b.y <= 0 && Math.abs(b.vy) < .2) { b.vx = b.vz = b.vy = 0; b.m.position.y = this.ground(b.x, b.z) + R + .01; continue; }
      const nx = b.x + b.vx*dt, nz = b.z + b.vz*dt, m = this.hit.move(b.x, b.z, b.vx*dt, b.vz*dt, R); if (Math.hypot(m[0]-nx, m[1]-nz) > .004) { const ex = m[0]-nx, ez = m[1]-nz, l = Math.hypot(ex, ez), n = (b.vx*ex + b.vz*ez)/l; if (n < 0) { b.vx -= 1.55*n*ex/l; b.vz -= 1.55*n*ez/l; } } const ox = b.x, oz = b.z; [b.x, b.z] = m;
      b.vy -= 9.8*dt; b.y += b.vy*dt; if (b.y < 0) { b.y = 0; b.vy = b.vy < -1 ? -b.vy*.5 : 0; } if (b.y === 0) { const k = Math.max(0, 1 - (1.05/Math.max(v, .1) + .32)*dt); b.vx *= k; b.vz *= k; }
      const mx = b.x - ox, mz = b.z - oz, l = Math.hypot(mx, mz); if (l > 1e-5) b.m.quaternion.premultiply(Q.setFromAxisAngle(AX.set(mz/l, 0, -mx/l), l/R)); b.m.position.set(b.x, this.ground(b.x, b.z) + R + .01 + b.y, b.z); }
    for (const c of this.cats) { const d = Math.hypot(c.x - pl.x, c.z - pl.z); c.m.visible = d < 70; if (d > 70) continue; if (d < 7) { const w = Math.atan2(-(pl.z - c.z), pl.x - c.x), e = Math.atan2(Math.sin(w - c.m.rotation.y), Math.cos(w - c.m.rotation.y)); c.m.rotation.y += e*(1 - Math.exp(-dt*2.5)); } c.m.scale.y = 1.12*(1 + Math.sin(t*2.1 + c.x)*.012); if (c.hop > 0) { c.hop -= dt; c.m.position.y = .01 + Math.abs(Math.sin(c.hop*7))*.12; } else c.m.position.y = .01; if (me && !c.found && d < 3) { c.found = true; c.hop = .9; out.cat = c; } }
    if (me) for (const g of this.guards) { const d = Math.hypot(g.x - pl.x, g.z - pl.z); if (d < 5.5 && (!out.guard || d < out.d)) { out.guard = g; out.d = d; } }
    return out;
  }
}
const Q = new THREE.Quaternion(), AX = new THREE.Vector3();
function nearestWay(P, x, z) { for (let m = .3; m < 5.2; m += .7) if (P.onRoad(x, z, m) || P.onPath(x, z, m) || P.line.project(x, z).d < 3.3 + m) return m; return 9; }
