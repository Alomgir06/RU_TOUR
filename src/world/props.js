import * as THREE from 'three';
import { Geo, rgb, rng } from '../util.js';
import { D } from '../layout.js';
import { campus, U } from './light.js';
import { glow, leaves } from './textures.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function tuftCards(g, r) { for (let i = 0; i < 46; i++) { const y = 1 - 1.55*(i+.5)/46, s = Math.sqrt(1-y*y), a = i*2.39996, n = V(Math.cos(a)*s, y, Math.sin(a)*s), c = V(n.x*.42, .46 + n.y*.4, n.z*.42), t = V(-Math.sin(a), 0, Math.cos(a)).applyAxisAngle(n, r()*3), u = new THREE.Vector3().crossVectors(n, t), h = .27, k = .62 + .4*(y*.5+.5), cell = r()*4|0, b = g.n; n.y += .35; n.normalize(); for (const [x, z] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const p = c.clone().addScaledVector(t, x*h).addScaledVector(u, z*h); g.v(p.x, Math.max(.0, p.y), p.z, n.x, n.y, n.z, (cell%2)/2 + (x+1)/4, (cell>>1)/2 + (z+1)/4, [k, k, k]); } g.idx.push(b, b+1, b+2, b, b+2, b+3); } g.ball(0, .42, 0, .36, .4, .36, [.05, .07, .03], 7, 5); }
export function props(scene, P) {
  const g = new Geo(), L = P.line, steel = rgb(0x4b5450), wood = rgb(0x8a5a35), conc = rgb(0xb5afa2);
  // --- street poles: tall pale steel tube on a concrete block, short cross-arm on top, small lamp on a side arm (as photographed)
  const pale = rgb(0xb9bcb8), dk = rgb(0x5d625f), lg = new Geo(); lg.box(0, .13, 0, .42, .15, .42, conc); lg.tube([V(0,.2,0), V(0,3,0), V(0,3.02,0), V(0,6.2,0), V(0,6.22,0), V(0,9.1,0)], [.085,.085,.068,.068,.05,.045], 8, pale, true); lg.tube([V(0,6.35,0), V(.55,6.62,0), V(1.25,6.66,0)], [.025,.022,.02], 6, dk); lg.box(1.42, 6.64, 0, .2, .04, .085, dk); lg.box(0, 8.75, 0, .04, .04, .62, dk); for (const z of [-.55, 0, .55]) lg.tube([V(0,8.78,z), V(0,8.95,z)], [.03,.02], 6, rgb(0x7a3b28));
  const hg = new Geo(); hg.box(1.42, 6.585, 0, .17, .02, .07, [1,1,1], 1, 0, true);
  const lm = campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 }), { n: 1 }), hm = new THREE.MeshBasicMaterial({ color: 0x9a9a92 });
  const lo = new Geo(); lo.box(0, .13, 0, .42, .15, .42, conc); lo.tube([V(0,.2,0), V(0,9.1,0)], [.085,.05], 4, pale); lo.tube([V(0,6.35,0), V(1.25,6.66,0)], [.025,.02], 3, dk); lo.box(1.42, 6.64, 0, .2, .04, .085, dk); P.lamps.sort((u, v) => (u.minor ? 1 : 0) - (v.minor ? 1 : 0)); const Nm = P.lamps.filter(l => !l.minor).length, a2 = new THREE.InstancedMesh(lo.build(), lm, Math.max(1, P.lamps.length - Nm)); a2.count = P.lamps.length - Nm; a2.frustumCulled = false; scene.add(a2);
  const N = P.lamps.length, a = new THREE.InstancedMesh(lg.build(), lm, Nm), b = new THREE.InstancedMesh(hg.build(), hm, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = [];
  P.lamps.forEach((l, i) => { const k = l.small ? .62 : l.minor ? .85 : 1; q.setFromAxisAngle(V(0,1,0), l.rot); m.compose(V(l.x, 0, l.z), q, V(k,k,k)); (i < Nm ? a : a2).setMatrixAt(i < Nm ? i : i - Nm, m); b.setMatrixAt(i, m); const h = V(1.42, 6.5, 0).applyMatrix4(m); l.hx = h.x; l.hz = h.z; pos.push(h.x, h.y, h.z); }); a.castShadow = true; a.frustumCulled = b.frustumCulled = false; scene.add(a, b);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const halo = new THREE.Points(pg, new THREE.PointsMaterial({ map: glow(), size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); halo.frustumCulled = false; scene.add(halo);
  // --- overhead lines between consecutive poles
  { const wp = [], ps = P.lamps.filter(l => l.wire); for (let i = 1; i < ps.length; i++) { const A = ps[i-1], B = ps[i], d = Math.hypot(A.x-B.x, A.z-B.z); if (d > 45) continue; for (const o of [-.55, 0, .55]) { const pt = t => [A.x + (B.x-A.x)*t, 8.95 - 4*.45*t*(1-t), A.z + (B.z-A.z)*t + o]; for (let k = 0; k < 8; k++) wp.push(...pt(k/8), ...pt((k+1)/8)); } } const wgm = new THREE.BufferGeometry(); wgm.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); scene.add(new THREE.LineSegments(wgm, new THREE.LineBasicMaterial({ color: 0x2a2c2b, transparent: true, opacity: .75 }))); }
  // --- clipped bushes
  { const r = rng(515), bg = new Geo(), T2 = tuftCards(bg, r); const bm = campus(new THREE.MeshLambertMaterial({ map: leaves(true), vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), { thin: 1 }), geo = bg.build(), cells = new Map(); for (const b of P.bushes) { const k = Math.floor(b.x/110) + ',' + Math.floor(b.z/110); (cells.get(k) || cells.set(k, []).get(k)).push(b); }
    for (const list of cells.values()) { const im = new THREE.InstancedMesh(geo, bm, list.length); list.forEach((b, i) => { m.compose(V(b.x, 0, b.z), q.setFromAxisAngle(V(0,1,0), r()*6.28), V(b.s*1.1, b.s, b.s*1.1)); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color().setHSL(.27 + r()*.05, .25, .72 + r()*.25)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } }
  // --- benches: plain concrete slabs on two legs, red or grey tops
  for (const c of P.benches) { const { x, z, dx, dz, side } = c, at = (u, v) => [x + dx*u - dz*v*side, z + dz*u + dx*v*side]; // v > 0 away from road
    let p = at(0, 0); g.box(p[0], .03, p[1], 1.15, .05, .5, conc, dx, dz); for (const u of [-.6, .6]) { p = at(u, 0); g.box(p[0], .24, p[1], .09, .2, .19, conc, dx, dz); } p = at(0, 0); g.box(p[0], .47, p[1], .88, .045, .24, (x*7|0)%3 ? rgb(0x8f3a30) : conc, dx, dz, true); }
  // --- walls: mapped ones at their mapped place, otherwise a low estimated campus wall behind the footpath
  const brick = rgb(0x9a4f41), plaster = rgb(0xb98a7c), cap = rgb(0xc9c0ad);
  const wall = (ax, az, bx, bz, h) => { const l = Math.hypot(bx-ax, bz-az); if (l < .1) return; const dx = (bx-ax)/l, dz = (bz-az)/l, n = Math.max(1, Math.round(l/3)); g.box((ax+bx)/2, h/2-.05, (az+bz)/2, l/2, h/2+.05, .09, plaster, dx, dz); g.box((ax+bx)/2, .2, (az+bz)/2, l/2, .25, .12, brick, dx, dz); g.box((ax+bx)/2, h+.03, (az+bz)/2, l/2, .045, .15, cap, dx, dz, true); for (let i = 0; i <= n; i++) { const t = i/n; g.box(ax+(bx-ax)*t, h/2+.05, az+(bz-az)*t, .16, h/2+.1, .16, brick, dx, dz); g.box(ax+(bx-ax)*t, h+.19, az+(bz-az)*t, .2, .04, .2, cap, dx, dz, true); } };
  const fence = (ax, az, bx, bz, h) => { const l = Math.hypot(bx-ax, bz-az), dx = (bx-ax)/l, dz = (bz-az)/l, n = Math.ceil(l/2.6); for (const y of [h*.35, h*.9]) g.box((ax+bx)/2, y, (az+bz)/2, l/2, .02, .02, steel, dx, dz, true); for (let i = 0; i <= n; i++) g.box(ax+(bx-ax)*i/n, h/2, az+(bz-az)*i/n, .03, h/2, .03, steel); };
  const hedge = (ax, az, bx, bz, h) => { const l = Math.hypot(bx-ax, bz-az); g.box((ax+bx)/2, h/2, (az+bz)/2, l/2, h/2, .35, rgb(0x4c6430), (bx-ax)/l, (bz-az)/l); };
  for (const w of P.walls) for (let i = 1; i < w.pts.length; i++) { const f = /fence/.test(w.kind) ? fence : /hedge/.test(w.kind) ? hedge : wall; f(...w.pts[i-1], ...w.pts[i], w.height || (f === hedge ? 1 : 1.7)); }
  for (const w of P.estWalls) for (let s = w.a; s < w.b - .1; s += 6) { const p = L.at(s, w.side*D.wall), c = L.at(Math.min(s+6, w.b), w.side*D.wall); wall(p.x, p.z, c.x, c.z, 1.75); }
  // --- litter bins beside every third bench
  P.benches.forEach((c, i) => { if (i%3) return; const x = c.x + c.dx*1.5, z = c.z + c.dz*1.5; g.tube([V(x,.02,z), V(x,.75,z)], [.2,.25], 10, rgb(0x2f6b4a), true); });
  const me = new THREE.Mesh(g.build(), campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), { grime: .5 })); me.castShadow = me.receiveShadow = true; scene.add(me);
  return { setLamp(v) { halo.material.opacity = v*.9; hm.color.setRGB(.6 + 3*v, .6 + 2.1*v, .55 + 1.1*v); } };
}
/** Bilingual name boards (set in the bundled font). Text is drawn only after the font has loaded. */
export function board(scene, x, z, yaw, bn, en, w = 2.5) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 448; const g = c.getContext('2d');
  g.fillStyle = '#123f2e'; g.fillRect(0, 0, 1024, 448); g.strokeStyle = '#f2ead6'; g.lineWidth = 9; g.strokeRect(24, 24, 976, 400); g.fillStyle = '#f6f0e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t, s, y, wt) => { do { g.font = `${wt} ${s}px "Hind Siliguri"`; s -= 6; } while (g.measureText(t).width > 900); g.fillText(t, 512, y); }; fit(bn, 190, 185, 700); fit(en, 78, 345, 600);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const h = w*448/1024, G = new THREE.Group();
  const face = campus(new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), { n: 1 }), back = campus(new THREE.MeshStandardMaterial({ color: 0x4b5450, roughness: .7 }), { n: 1 });
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face); p.position.set(0, 1.25 + h/2, s*.035); if (s < 0) p.rotation.y = Math.PI; G.add(p); }
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w+.08, h+.08, .06), back); slab.position.y = 1.25 + h/2; G.add(slab); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.4 + h, 8), back); p.position.set(s*(w/2-.2), (1.4+h)/2 - .1, 0); G.add(p); }
  G.position.set(x, 0, z); G.rotation.y = yaw; G.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(G); return G;
}
